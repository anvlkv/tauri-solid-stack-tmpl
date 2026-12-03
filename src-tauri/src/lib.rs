//! Core entry point: plugins, per-window state, the native menu and the main window.

mod commands;
mod dto;
mod i18n;
mod identity;
mod menu;
mod window;

use tauri::Manager;

/// Log targets: stdout always, plus a file when the E2E suite (or a packager)
/// points `__APP_PREFIX___LOG_DIR` at a writable directory. The OS log directory is
/// deliberately not the default: the plugin aborts start-up when it cannot create
/// it, which is exactly what a sandboxed CI runner and a read-only bundle do.
fn log_targets() -> Vec<tauri_plugin_log::Target> {
    let mut targets = vec![tauri_plugin_log::Target::new(
        tauri_plugin_log::TargetKind::Stdout,
    )];
    if let Ok(dir) = std::env::var("__APP_PREFIX___LOG_DIR") {
        targets.push(tauri_plugin_log::Target::new(
            tauri_plugin_log::TargetKind::Folder {
                path: std::path::PathBuf::from(dir),
                file_name: None,
            },
        ));
    }
    targets
}

pub fn run() {
    // The E2E service sets this; a normal launch must not bind the fixed port.
    let e2e = std::env::var(tauri_plugin_wdio_webdriver::PORT_ENV_VAR).is_ok();

    let mut builder = tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(log::LevelFilter::Info)
                .targets(log_targets())
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_store::Builder::default().build());

    if e2e {
        builder = builder
            .plugin(tauri_plugin_wdio::init())
            .plugin(tauri_plugin_wdio_webdriver::init());
    }

    builder
        .manage(window::WindowRegistry::default())
        .setup(|app| {
            log::info!(
                "{} {} starting",
                identity::APP_NAME,
                env!("CARGO_PKG_VERSION")
            );

            // Resolve the locale before anything user-facing is built.
            i18n::init(app.handle());

            let menu = menu::build(app.handle())?;
            app.set_menu(menu)?;
            app.on_menu_event(|app, event| menu::on_menu_event(app, &event));

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                window
                    .app_handle()
                    .state::<window::WindowRegistry>()
                    .remove(window.label());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            commands::e2e_enabled,
            commands::initial_locale,
            commands::set_app_locale,
            commands::open_popout_window,
            commands::popout_view,
            commands::focus_popout,
            commands::open_project_window,
            commands::open_shortcuts_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
