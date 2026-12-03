---
name: i18n
description: Build and maintain localisation for this app across the SolidJS frontend, the Tauri/Rust backend, the Astro landing page, and the Markdown docs. Defines the supported locales (en, zh-CN), the single locale list, i18next namespaces, the saved → OS → webview → English detection chain, Fluent messages in Rust, Astro i18n routing and language links, translated docs, and the pre-release checks. Use when adding a locale, wiring locale detection, translating UI strings or manual pages, or reviewing a translation change.
---

# Localisation

One system, four surfaces: SolidJS frontend, Rust backend, Astro landing, Markdown docs.

## Locale policy

| Locale  | Language            | Direction | URL prefix |
| ------- | ------------------- | --------- | ---------- |
| `en`    | English             | LTR       | `/en/`     |
| `zh-CN` | Simplified Chinese  | LTR       | `/zh-CN/`  |

- Use these exact identifiers everywhere: code, URLs, Fluent, storage.
- English is the source language and the fallback for every missing translation.
- Use `zh-CN`, never bare `zh`.
- Plural categories: English needs `one`/`other`; Chinese keeps `other`.
- One list owns the locales. Derive every consumer from it; never restate the
  array. There are two hand-kept copies that must stay in step:
  - `src/lib/locales.ts` — the app (frontend).
  - `landing/src/i18n/ui.ts` — the landing.
- The Rust list lives in `src-tauri/src/i18n.rs` and a unit test asserts it
  against the TypeScript file.

## The shared locale module

`src/lib/locales.ts`:

```ts
export const locales = ["en", "zh-CN"] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = "en";

// Maps system tags (en-GB, zh-Hans-CN, zh-TW) onto a supported locale.
export function normaliseLocale(value: string | null | undefined): AppLocale {
  /* zh-Hans / zh-* → zh-CN; en-* → en; anything else → en */
}

// Every current locale is LTR; the set makes RTL a data change, not a redesign.
export function isRtl(locale: AppLocale): boolean;
```

Rules:

- Normalise at **every** boundary: storage, OS, `navigator`, URL, IPC.
- Never let an unsupported value reach the UI.
- Add a locale by adding it here, in `landing/src/i18n/ui.ts`, in `SUPPORTED`
  (`src-tauri/src/i18n.rs`), and in `NAMES` there — then fill the files below.

## Detection order

```text
saved preference → OS locale → webview candidates → English
```

The Rust core resolves it, because the native menu must be localised before any
webview exists (`src-tauri/src/i18n.rs`, `choose`). The frontend asks the core
over IPC and supplies the webview candidates:

```ts
// src/lib/locale.ts
export async function getInitialLocale(): Promise<AppLocale> {
  try {
    return normaliseLocale(await invoke<string>("initial_locale", { candidates: candidates() }));
  } catch {
    return getWebviewLocale() || defaultLocale;
  }
}
```

- Resolve the locale **once, before the first render**.
- On every change, apply `html[lang]` and `html[dir]` (see `applyDocumentLocale`).
- Subscribe to `app:locale` (`watchLocale`) to follow the native menu switch.

## SolidJS frontend

Install `i18next` and `solid-i18next`. Structure:

```text
src/i18n/
  catalogues.ts          # namespaces + per-locale catalogue map
  index.ts               # initI18n / changeLocale / applyDocumentLocale
  locales/en/{shell,errors}.json
  locales/zh-CN/{shell,errors}.json
```

- **Namespaces are surfaces, not components** (`shell`, `errors`, …). Declare
  them in `src/i18n/catalogues.ts`; a parity test walks every namespace.
- Every key exists in every locale, with no extras, and no string is empty.
- English is the source; a missing key renders English, never a raw key.

```ts
// src/i18n/catalogues.ts
export const namespaces = ["shell", "errors"] as const;
export const catalogues: Record<AppLocale, Record<Namespace, Catalogue>> = { /* … */ };
```

Translators (`src/lib/i18nT.ts`):

```ts
useNsT(namespace)            // reactive, for components
translate(namespace, key, o) // module-level helpers; reads a languageRevision signal
```

- **Call `t(...)` inside JSX.** A translated string assigned to a plain `const`
  outside a reactive scope will not update on a language change. Module-level
  helpers must use `translate` (it tracks the revision signal).
- Change language with `changeLocale(next)`: it changes i18next **and** writes
  `html[lang]`/`dir`. Never persist without applying, or the reverse.
- Values are data, not translations: language endonyms (English, 简体中文) live
  in `NAMES` (Rust) and the landing, never through the catalogs.

Format values with `Intl`, seeded with the active locale — never hand-roll month
names or unit words:

```ts
new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(date);
new Intl.NumberFormat(locale, { style: "unit", unit: "second", unitDisplay: "long" }).format(s);
```

## Rust backend

User-facing text goes through Fluent; logs, error codes and IPC panic text stay
English. Files:

```text
src-tauri/locales/en/app.ftl
src-tauri/locales/zh-CN/app.ftl
```

```ftl
menu-file = File
menu-view-language = Language
menu-help-about = About
```

Key points in `src-tauri/src/i18n.rs`:

- `SUPPORTED`, `DEFAULT`, `NAMES`, the `BUNDLES` map (`include_str!`), and the
  active-locale `RwLock`.
- `tr(id)` → active locale, then English, then the id. Never a panic.
- `set_app_locale(app, locale)` persists to the app-level store
  (`settings.json` / `locale`), rebuilds the native menu, and emits `app:locale`.
  This is the **View → Language** switch.
- Message ids are identical across every `.ftl` file. A missing id is a bug caught
  by `every_message_exists_in_every_locale`, not a runtime surprise.

## Astro landing

Plain Astro with one page per locale; no Starlight.

```text
landing/src/i18n/ui.ts                 # one flat Copy shape per locale
landing/src/pages/[locale]/index.astro # getStaticPaths from `locales`
landing/src/pages/index.astro          # redirects to /en/
landing/src/layouts/Base.astro         # html lang, language links
```

- `ui.ts` exports `locales`, a `Copy` interface, and `ui: Record<LandingLocale, Copy>`.
  Both locales must implement the whole interface — a missing key is a type error.
  `tl(locale)` normalises before lookup and falls back to English.
- `getStaticPaths` returns `locales.map((locale) => ({ params: { locale } }))`.
- `Base.astro` sets `<html lang={locale} dir="ltr">` and renders the language
  links with `aria-current` on the active one.
- Keep `landing/src/i18n/ui.ts`'s `locales` in step with `src/lib/locales.ts`.
- If you add alternate-link metadata, emit one per locale plus `x-default → en`.

## Docs

- Mirror locale directories with **identical filenames and slugs**:
  `docs/manual/en/` and `docs/manual/zh-CN/`.
- Translate titles, descriptions, headings, prose, lists, and image alt text.
- Never translate commands, code, API names, JSON keys, HTTP headers, status
  codes, or the product name unless an approved localised name exists.
- Keep heading levels and section order aligned across languages.
- Editing English prose makes every translation stale until it is refreshed.

## Quality checks

- Every UI key exists in every locale and namespace, no extras, none empty.
- Every Fluent message id exists in every `.ftl` file.
- `src/lib/locales.ts`, `landing/src/i18n/ui.ts`, and Rust `SUPPORTED` agree.
- Every landing route resolves for every locale and `html[lang]` matches.
- Every `docs/manual` slug exists in every locale directory.
- The saved locale survives restart and wins over OS detection.
- A missing translation renders English, never a raw key or raw key path.
- Chinese has no bad line breaks or missing CJK/Latin spacing.

Gates (run the narrowest that covers the change):

| Changed            | Run                                             |
| ------------------ | ----------------------------------------------- |
| Frontend strings   | `npm run typecheck`; `npm run test:unit`        |
| Rust messages      | `cargo test` in `src-tauri/`                    |
| Landing            | `npm run check:landing`; `npm run build:landing` |
| Native menu/locale | `cargo test`, then switch language in `tauri dev` |

## Release order

1. English strings and English docs first.
2. Run the parity checks (frontend, Rust, landing routes, docs slugs).
3. Translate `zh-CN`.
4. Typecheck the frontend, test Rust, check and build the landing, bundle Tauri.
5. Switch language manually in the app; verify fallback and the native menu.
6. Verify OS-locale detection on Windows, macOS and Linux.
7. Review Chinese typography and CJK/Latin spacing.
