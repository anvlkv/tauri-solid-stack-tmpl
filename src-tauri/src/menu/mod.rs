//! Native application menu (File / Edit / View / Window / Help).
//!
//! Items that need a webview are handled natively here (New Window, Close,
//! Language, Keyboard Shortcuts); About is emitted to the frontend as
//! `app:about`, because the dialog is frontend content.

use tauri::menu::MenuEvent;
use tauri::{AppHandle, Emitter, Manager, Runtime};

mod build;

pub use build::build;

/// Rebuild and install the menu (after a language change).
pub fn rebuild<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let menu = build(app)?;
    app.set_menu(menu)?;
    Ok(())
}

/// Route one menu event. Window creation and menu rebuilds run off the menu's
/// main thread: doing either synchronously can deadlock the event loop on Windows.
pub fn on_menu_event(app: &AppHandle, event: &MenuEvent) {
    match event.id().as_ref() {
        "file-new-window" => {
            let handle = app.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(err) = crate::commands::open_project_window(handle).await {
                    log::warn!("could not open a project window: {err}");
                }
            });
        }
        "file-close" => {
            for window in app.webview_windows().values() {
                if window.is_focused().unwrap_or(false) {
                    let _ = window.close();
                    break;
                }
            }
        }
        "help-shortcuts" => {
            let handle = app.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(err) = crate::commands::open_shortcuts_window(handle).await {
                    log::warn!("could not open the shortcuts window: {err}");
                }
            });
        }
        "help-about" => {
            if let Err(err) = app.emit("app:about", ()) {
                log::warn!("could not emit the about event: {err}");
            }
        }
        id if id.starts_with("language-") => {
            let handle = app.clone();
            let locale = id.trim_start_matches("language-").to_string();
            tauri::async_runtime::spawn(async move {
                crate::i18n::set_app_locale(&handle, &locale);
            });
        }
        _ => {}
    }
}
