//! IPC commands: identity, locale, and the native window surface.

use tauri::{AppHandle, Manager, WebviewWindow};

use crate::dto::AppInfo;
use crate::identity::APP_NAME;
use crate::window::{next_label, raise, raise_popout, WindowRegistry};

/// The running binary's identity, for the About dialog.
#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        name: APP_NAME.to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

/// Whether this process was launched by the E2E service, i.e. the only case where
/// the WebDriver plugins are registered and the frontend loads the test plugin.
#[tauri::command]
pub fn e2e_enabled() -> bool {
    std::env::var(tauri_plugin_wdio_webdriver::PORT_ENV_VAR).is_ok()
}

/// The locale this window should render in, given the webview's candidates.
#[tauri::command]
pub fn initial_locale(app: AppHandle, candidates: Vec<String>) -> String {
    crate::i18n::resolve_with_candidates(&app, &candidates).to_string()
}

/// Change the active locale: persist it, rebuild the menu and broadcast `app:locale`.
#[tauri::command]
pub fn set_app_locale(app: AppHandle, locale: String) -> String {
    crate::i18n::set_app_locale(&app, &locale).to_string()
}

/// Open a popout window for one Workbench view, or raise the one already open.
///
/// The new window is a view of the *calling* window's project: `popout_view`
/// tells its frontend which view to render, and `focus_popout` lets the parent
/// avoid opening a duplicate tab.
#[tauri::command]
pub async fn open_popout_window(window: WebviewWindow, view: String) -> Result<(), String> {
    let app = window.app_handle();
    let registry = app.state::<WindowRegistry>();
    if let Some(existing) = registry.popout_for(window.label(), &view) {
        if raise_popout(app, &existing) {
            return Ok(());
        }
    }

    let label = next_label("popout");
    registry.add_popout(&label, window.label(), &view);
    let built =
        tauri::WebviewWindowBuilder::new(app, &label, tauri::WebviewUrl::App("index.html".into()))
            .title(APP_NAME)
            .inner_size(900.0, 640.0)
            .min_inner_size(480.0, 360.0)
            .build();

    if let Err(err) = built {
        registry.remove(&label);
        return Err(err.to_string());
    }
    Ok(())
}

/// The view a popout window shows, or `None` for a regular project window.
#[tauri::command]
pub fn popout_view(window: WebviewWindow) -> Option<String> {
    window
        .app_handle()
        .state::<WindowRegistry>()
        .popout_view(window.label())
}

/// Raise the popout showing `view`, if any. Used by `openView` to avoid a
/// duplicate tab when the view already lives in its own window.
#[tauri::command]
pub fn focus_popout(window: WebviewWindow, view: String) -> bool {
    let app = window.app_handle();
    let registry = app.state::<WindowRegistry>();
    registry
        .popout_for(window.label(), &view)
        .map(|label| raise_popout(app, &label))
        .unwrap_or(false)
}

/// Open a new, independent project window (its own frontend and core state).
///
/// Asynchronous because creating a window from a synchronous command deadlocks
/// on Windows.
#[tauri::command]
pub async fn open_project_window(app: AppHandle) -> Result<(), String> {
    let label = next_label("project");
    tauri::WebviewWindowBuilder::new(&app, &label, tauri::WebviewUrl::App("index.html".into()))
        .title(APP_NAME)
        .inner_size(1280.0, 800.0)
        .min_inner_size(960.0, 600.0)
        .build()
        .map_err(|err| err.to_string())?;
    Ok(())
}

/// Open (or raise) the app-wide Keyboard Shortcuts window.
#[tauri::command]
pub async fn open_shortcuts_window(app: AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("shortcuts") {
        raise(&existing);
        return Ok(());
    }
    tauri::WebviewWindowBuilder::new(
        &app,
        "shortcuts",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title(APP_NAME)
    .inner_size(760.0, 720.0)
    .min_inner_size(520.0, 420.0)
    .build()
    .map_err(|err| err.to_string())?;
    Ok(())
}
