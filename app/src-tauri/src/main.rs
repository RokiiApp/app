mod services;
mod toggle_window_visibility;
mod linux_session;
mod plugin_runtime;
mod secrets;
mod stt;

use crate::services::get_installed_apps::get_installed_apps;
use crate::services::get_file_icon::get_file_icon;
use crate::services::open_app_by_id::open_app_by_id;
use crate::services::open_devtools::open_devtools;

use tauri::tray::{MouseButton, TrayIconEvent};
use tauri::{generate_handler, Emitter, Manager};
use toggle_window_visibility::toggle_window_visibility;
use linux_session::get_linux_session_type;
use plugin_runtime::{PluginRuntimeState, plugin_reply};
use plugin_runtime::internal::plugin_worker_call;
use plugin_runtime::lifecycle::plugin_lifecycle_command;
use plugin_runtime::paths::plugin_runtime_read_file;
use secrets::{plugin_secret_setting_set, plugin_secrets_clear};
use stt::{stt_stop, stt_stop_all, stt_transcribe, SttState};

#[derive(Clone, serde::Serialize)]
struct Payload {
    args: Vec<String>,
    cwd: String,
}

fn main() {
    let toggle_on_start = std::env::args().any(|arg| arg == "--toggle");

    tauri::Builder::default()
        .setup(move |app| {
            app.manage(PluginRuntimeState::new(app.handle().clone()));
            app.manage(SttState::default());
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.center();
                let _ = window.show();
                let _ = window.set_focus();

                if toggle_on_start {
                    let is_visible = window.is_visible().unwrap_or(false);
                    if is_visible {
                        let _ = window.set_focus();
                    }
                }
            }
            Ok(())
        })
        // A right click opens the menu of the tray icon, which the desktop handles.
        // The frontend toggles the window, as it also clears the input
        .on_tray_icon_event(|app, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                let _ = app.emit_to("main", "tray-click", ());
            }
        })
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_global_shortcut::Builder::default().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            let toggle_requested = argv.iter().any(|arg| arg == "--toggle");

            app.emit_to("main", "single-instance", Payload { args: argv, cwd })
                .unwrap();

            if toggle_requested {
                if let Some(window) = app.get_webview_window("main") {
                    toggle_window_visibility::toggle_window(window);
                }
            }
        }))
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .invoke_handler(generate_handler![
            toggle_window_visibility,
            get_linux_session_type,
            get_installed_apps,
            get_file_icon,
            open_app_by_id,
            open_devtools,
            plugin_lifecycle_command,
            plugin_worker_call,
            plugin_reply,
            plugin_runtime_read_file,
            plugin_secrets_clear,
            plugin_secret_setting_set,
            stt_transcribe,
            stt_stop,
            stt_stop_all
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
