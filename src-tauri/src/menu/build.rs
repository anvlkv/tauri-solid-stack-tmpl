//! The application menu's items and submenus.

use tauri::menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Runtime};

use crate::i18n;

/// The **View → Language** radio group, one item per supported locale, named in
/// its own language. The menu is rebuilt after a change.
fn language_submenu<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Submenu<R>> {
    let active = i18n::active();
    let mut items = Vec::with_capacity(i18n::names().len());
    for (locale, name) in i18n::names() {
        items.push(CheckMenuItem::with_id(
            app,
            format!("language-{locale}"),
            *name,
            true,
            *locale == active,
            None::<&str>,
        )?);
    }
    let refs: Vec<&dyn IsMenuItem<R>> = items
        .iter()
        .map(|item| item as &dyn IsMenuItem<R>)
        .collect();
    Submenu::with_items(app, i18n::tr("menu-view-language"), true, &refs)
}

/// Build the application menu, ready for `App::set_menu`.
pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let new_window = MenuItem::with_id(
        app,
        "file-new-window",
        i18n::tr("menu-file-new-window"),
        true,
        Some("CmdOrCtrl+Shift+N"),
    )?;
    let close = MenuItem::with_id(
        app,
        "file-close",
        i18n::tr("menu-file-close"),
        true,
        Some("CmdOrCtrl+W"),
    )?;
    let file = Submenu::with_items(
        app,
        i18n::tr("menu-file"),
        true,
        &[&new_window, &PredefinedMenuItem::separator(app)?, &close],
    )?;

    let edit = Submenu::with_items(
        app,
        i18n::tr("menu-edit"),
        true,
        &[
            &PredefinedMenuItem::cut(app, None)?,
            &PredefinedMenuItem::copy(app, None)?,
            &PredefinedMenuItem::paste(app, None)?,
            &PredefinedMenuItem::select_all(app, None)?,
        ],
    )?;

    let view = Submenu::with_items(
        app,
        i18n::tr("menu-view"),
        true,
        &[
            &PredefinedMenuItem::fullscreen(app, None)?,
            &language_submenu(app)?,
        ],
    )?;

    let window = Submenu::with_items(
        app,
        i18n::tr("menu-window"),
        true,
        &[
            &PredefinedMenuItem::minimize(app, None)?,
            &PredefinedMenuItem::maximize(app, None)?,
        ],
    )?;

    let about = MenuItem::with_id(
        app,
        "help-about",
        i18n::tr("menu-help-about"),
        true,
        None::<&str>,
    )?;
    let shortcuts = MenuItem::with_id(
        app,
        "help-shortcuts",
        i18n::tr("menu-help-shortcuts"),
        true,
        Some("CmdOrCtrl+/"),
    )?;
    let help = Submenu::with_items(app, i18n::tr("menu-help"), true, &[&about, &shortcuts])?;

    #[cfg(target_os = "macos")]
    let app_menu = Submenu::with_items(
        app,
        crate::identity::APP_NAME,
        true,
        &[
            &about,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::hide(app, None)?,
            &PredefinedMenuItem::hide_others(app, None)?,
            &PredefinedMenuItem::show_all(app, None)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::quit(app, None)?,
        ],
    )?;

    #[cfg(target_os = "macos")]
    let menu = Menu::with_items(app, &[&app_menu, &file, &edit, &view, &window, &help])?;
    #[cfg(not(target_os = "macos"))]
    let menu = Menu::with_items(app, &[&file, &edit, &view, &window, &help])?;

    Ok(menu)
}
