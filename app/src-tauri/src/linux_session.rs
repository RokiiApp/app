#[tauri::command]
pub fn get_linux_session_type() -> String {
    #[cfg(target_os = "linux")]
    {
        if std::env::var("XDG_SESSION_TYPE")
            .ok()
            .map(|value| value.eq_ignore_ascii_case("wayland"))
            .unwrap_or(false)
            || std::env::var_os("WAYLAND_DISPLAY").is_some()
        {
            return "wayland".to_string();
        }

        if std::env::var_os("DISPLAY").is_some() {
            return "x11".to_string();
        }

        return "unknown".to_string();
    }

    #[cfg(not(target_os = "linux"))]
    {
        "unsupported".to_string()
    }
}
