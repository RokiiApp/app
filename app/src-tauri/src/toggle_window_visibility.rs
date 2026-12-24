use tauri::WebviewWindow;

#[tauri::command]
pub fn toggle_window_visibility(window: WebviewWindow) {
    toggle_window(window);
}

pub fn toggle_window(window: WebviewWindow) {
    let is_visible = window.is_visible().unwrap_or(false);

    if is_visible {
        let _ = window.hide();
        return;
    }

    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}
