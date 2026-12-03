//! Localisation foundation.
//!
//! One list of supported locales, resolved once at start-up (saved preference →
//! OS → English) and changeable from **View → Language**. User-facing Rust text
//! goes through Fluent ([`tr`]); the frontend mirrors the same list from
//! `src/lib/locales.ts` and translates its own strings through i18next.
//!
//! English is the source language and the fallback: a missing message renders the
//! English one, and a message missing everywhere returns its id — never a panic.

use std::collections::HashMap;
use std::sync::RwLock;

use fluent::concurrent::FluentBundle;
use fluent::{FluentArgs, FluentResource};
use once_cell::sync::Lazy;
use tauri::{AppHandle, Emitter, Runtime};
use tauri_plugin_store::StoreExt;
use unic_langid::LanguageIdentifier;

/// The supported locales. Must match `src/lib/locales.ts`; a unit test asserts it.
pub const SUPPORTED: [&str; 2] = ["en", "zh-CN"];

/// The source language and the fallback for every missing translation.
pub const DEFAULT: &str = "en";

/// The `tauri-plugin-store` file and key holding the saved preference. It lives
/// in the app-level store so the native menu — built before any webview exists —
/// can read it.
pub const STORE_FILE: &str = "settings.json";
pub const STORE_KEY: &str = "locale";

/// The event every window listens for; payload is the new locale id.
pub const LOCALE_EVENT: &str = "app:locale";

/// A locale's endonym (the name shown in the language switcher). Language names
/// are data, not translations, so they are never passed through Fluent.
const NAMES: [(&str, &str); 2] = [("en", "English"), ("zh-CN", "简体中文")];

static BUNDLES: Lazy<HashMap<&'static str, FluentBundle<FluentResource>>> = Lazy::new(|| {
    let sources: [(&'static str, &'static str); 2] = [
        ("en", include_str!("../locales/en/app.ftl")),
        ("zh-CN", include_str!("../locales/zh-CN/app.ftl")),
    ];
    sources
        .into_iter()
        .map(|(locale, source)| {
            let resource =
                FluentResource::try_new(source.to_string()).expect("invalid Fluent resource");
            let langid: LanguageIdentifier = locale.parse().expect("invalid language id");
            let mut bundle = FluentBundle::new_concurrent(vec![langid]);
            bundle
                .add_resource(resource)
                .expect("failed to add Fluent resource");
            (locale, bundle)
        })
        .collect()
});

static ACTIVE: Lazy<RwLock<&'static str>> = Lazy::new(|| RwLock::new(DEFAULT));

/// The `(id, endonym)` pairs, in menu order.
pub fn names() -> &'static [(&'static str, &'static str)] {
    debug_assert_eq!(NAMES.len(), SUPPORTED.len());
    &NAMES
}

/// Map a system tag (`en-GB`, `zh-Hans-CN`, `zh-TW`) onto a supported locale.
pub fn match_supported(value: &str) -> Option<&'static str> {
    let normalised = value.trim().to_ascii_lowercase();
    if normalised.is_empty() {
        return None;
    }
    let base = normalised
        .parse::<LanguageIdentifier>()
        .ok()
        .map(|id| id.language.to_string())
        .unwrap_or_else(|| {
            normalised
                .split(['-', '_'])
                .next()
                .unwrap_or("")
                .to_string()
        });
    match base.as_str() {
        "en" => Some("en"),
        "zh" => Some("zh-CN"),
        _ => None,
    }
}

/// Normalise a value to a supported locale, defaulting to English.
pub fn normalise(value: &str) -> &'static str {
    match_supported(value).unwrap_or(DEFAULT)
}

/// The active locale id.
pub fn active() -> &'static str {
    *ACTIVE.read().unwrap_or_else(|poison| poison.into_inner())
}

fn set_active(locale: &str) -> &'static str {
    let chosen = normalise(locale);
    *ACTIVE.write().unwrap_or_else(|poison| poison.into_inner()) = chosen;
    chosen
}

/// Translate a Fluent message in the active locale, falling back to English and
/// finally to the id itself.
pub fn tr(id: &str) -> String {
    format(id, None)
}

fn format(id: &str, args: Option<&FluentArgs>) -> String {
    lookup(active(), id, args)
        .or_else(|| lookup(DEFAULT, id, args))
        .unwrap_or_else(|| id.to_string())
}

fn lookup(locale: &str, id: &str, args: Option<&FluentArgs>) -> Option<String> {
    let bundle = BUNDLES.get(locale)?;
    let message = bundle.get_message(id)?.value()?;
    let mut errors = Vec::new();
    Some(
        bundle
            .format_pattern(message, args, &mut errors)
            .to_string(),
    )
}

#[cfg(test)]
pub(crate) fn has_message(locale: &str, id: &str) -> bool {
    BUNDLES
        .get(locale)
        .and_then(|bundle| bundle.get_message(id))
        .is_some()
}

/// Resolve and install the locale at start-up: the saved preference, else the OS
/// locale, else English. Called from `setup` before the menu is built.
pub fn init<R: Runtime>(app: &AppHandle<R>) -> &'static str {
    let chosen = choose(read_saved(app).as_deref(), detect_system(), &[]);
    set_active(chosen)
}

/// The detection chain: **saved → OS → webview candidates → English**. Unknown
/// values never win — they are skipped so the next source can be tried.
fn choose(
    saved: Option<&str>,
    system: Option<&'static str>,
    candidates: &[String],
) -> &'static str {
    saved
        .and_then(match_supported)
        .or(system)
        .or_else(|| candidates.iter().find_map(|value| match_supported(value)))
        .unwrap_or(DEFAULT)
}

/// The frontend's `initial_locale` query: resolves with the webview's candidates
/// and applies the answer when it differs from the start-up guess.
pub fn resolve_with_candidates<R: Runtime>(
    app: &AppHandle<R>,
    candidates: &[String],
) -> &'static str {
    let saved = read_saved(app);
    let resolved = choose(saved.as_deref(), detect_system(), candidates);
    if resolved != active() {
        set_active(resolved);
        let _ = crate::menu::rebuild(app);
    }
    resolved
}

/// Change the active locale: normalise, persist, rebuild the menu and broadcast
/// to every window.
pub fn set_app_locale<R: Runtime>(app: &AppHandle<R>, locale: &str) -> &'static str {
    let chosen = set_active(locale);
    write_saved(app, chosen);
    if let Err(err) = crate::menu::rebuild(app) {
        log::warn!("could not rebuild the menu for locale {chosen}: {err}");
    }
    if let Err(err) = app.emit(LOCALE_EVENT, chosen) {
        log::warn!("could not broadcast the locale change: {err}");
    }
    chosen
}

fn detect_system() -> Option<&'static str> {
    sys_locale::get_locale().and_then(|locale| match_supported(&locale))
}

fn read_saved<R: Runtime>(app: &AppHandle<R>) -> Option<String> {
    let store = app.store(STORE_FILE).ok()?;
    store
        .get(STORE_KEY)
        .and_then(|value| value.as_str().map(str::to_string))
}

fn write_saved<R: Runtime>(app: &AppHandle<R>, locale: &str) {
    let Ok(store) = app.store(STORE_FILE) else {
        return;
    };
    store.set(STORE_KEY, serde_json::json!(locale));
    if let Err(err) = store.save() {
        log::warn!("could not persist the locale: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn supported_order_matches_the_frontend() {
        let source = include_str!("../../src/lib/locales.ts");
        assert!(source.contains("[\"en\", \"zh-CN\"]"));
        for locale in SUPPORTED {
            assert!(source.contains(&format!("\"{locale}\"")));
        }
    }

    #[test]
    fn normalise_maps_system_tags() {
        assert_eq!(normalise("en-GB"), "en");
        assert_eq!(normalise("zh-Hans"), "zh-CN");
        assert_eq!(normalise("zh-TW"), "zh-CN");
        assert_eq!(normalise("xx-YY"), "en");
        assert_eq!(normalise(""), "en");
    }

    #[test]
    fn detection_prefers_saved_then_os_then_webview() {
        let none: &[String] = &[];
        let zh = ["zh-TW".to_string()];
        assert_eq!(choose(Some("zh-CN"), Some("en"), &zh), "zh-CN");
        assert_eq!(choose(None, Some("zh-CN"), none), "zh-CN");
        assert_eq!(choose(None, None, &zh), "zh-CN");
        assert_eq!(choose(None, None, none), "en");
        assert_eq!(choose(Some("xx-YY"), Some("zh-CN"), none), "zh-CN");
    }

    #[test]
    fn every_message_exists_in_every_locale() {
        for id in ["menu-file", "menu-view-language", "menu-help-about"] {
            for locale in SUPPORTED {
                assert!(has_message(locale, id), "{locale}: missing {id}");
            }
        }
    }

    #[test]
    fn tr_falls_back_to_english_then_the_id() {
        let previous = active();
        set_active("zh-CN");
        assert_eq!(tr("menu-file"), "文件");
        assert_eq!(tr("does-not-exist"), "does-not-exist");
        set_active(previous);
    }
}
