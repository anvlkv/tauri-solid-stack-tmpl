//! Native window registry.
//!
//! A window is the unit of a project. Each is a separate webview, so frontend
//! state is naturally per-window. A **popout** is a view of a project, not a
//! project of its own: its label is registered against the parent's, and the
//! frontend asks `popout_view` which view to render.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;

use tauri::{Manager, WebviewWindow};

/// Monotonic counter for unique window labels within this process.
static WINDOW_SEQ: AtomicU32 = AtomicU32::new(1);

pub fn next_label(prefix: &str) -> String {
    let n = WINDOW_SEQ.fetch_add(1, Ordering::Relaxed);
    format!("{prefix}-{n}")
}

/// Bring a window to the front (un-minimize first: `set_focus` alone can leave it behind).
pub fn raise<R: tauri::Runtime>(window: &WebviewWindow<R>) {
    let _ = window.unminimize();
    let _ = window.set_focus();
}

#[derive(Clone)]
struct PopoutEntry {
    parent: String,
    view: String,
}

/// Which popout windows exist, keyed by window label.
#[derive(Default)]
pub struct WindowRegistry {
    popouts: Mutex<HashMap<String, PopoutEntry>>,
}

impl WindowRegistry {
    pub fn add_popout(&self, label: &str, parent: &str, view: &str) {
        if let Ok(mut popouts) = self.popouts.lock() {
            popouts.insert(
                label.to_string(),
                PopoutEntry {
                    parent: parent.to_string(),
                    view: view.to_string(),
                },
            );
        }
    }

    /// The popout label already showing `view` for `parent`, if any.
    pub fn popout_for(&self, parent: &str, view: &str) -> Option<String> {
        self.popouts.lock().ok().and_then(|popouts| {
            popouts
                .iter()
                .find(|(_, entry)| entry.parent == parent && entry.view == view)
                .map(|(label, _)| label.clone())
        })
    }

    pub fn popout_view(&self, label: &str) -> Option<String> {
        self.popouts
            .lock()
            .ok()
            .and_then(|popouts| popouts.get(label).map(|entry| entry.view.clone()))
    }

    pub fn remove(&self, label: &str) {
        if let Ok(mut popouts) = self.popouts.lock() {
            popouts.remove(label);
        }
    }
}

/// Raise an existing popout, or `false` when there is none.
pub fn raise_popout<R: tauri::Runtime>(app: &tauri::AppHandle<R>, label: &str) -> bool {
    match app.get_webview_window(label) {
        Some(window) => {
            raise(&window);
            true
        }
        None => false,
    }
}
