use base64::{engine::general_purpose::STANDARD, Engine as _};

fn data_uri(bytes: &[u8], mime_type: &str) -> String {
    format!("data:{mime_type};base64,{}", STANDARD.encode(bytes))
}

#[cfg(target_os = "windows")]
#[tauri::command(async)]
pub async fn get_file_icon(file_path: String) -> String {
    match systemicons::get_icon(&file_path, 64) {
        Ok(bytes) => data_uri(&bytes, "image/png"),
        Err(_) => String::new(),
    }
}

#[cfg(target_os = "linux")]
#[tauri::command(async)]
pub async fn get_file_icon(file_path: String) -> String {
    use std::{env, fs, path::{Path, PathBuf}};

    fn icon_from_desktop_file(path: &Path) -> Option<String> {
        let contents = fs::read_to_string(path).ok()?;
        contents
            .lines()
            .find_map(|line| line.strip_prefix("Icon=").map(str::trim))
            .filter(|icon| !icon.is_empty())
            .map(str::to_string)
    }

    fn desktop_icon_path(app_id: &str) -> Option<PathBuf> {
        let mut dirs = Vec::<PathBuf>::new();
        if let Ok(home) = env::var("XDG_DATA_HOME") {
            dirs.push(PathBuf::from(home).join("applications"));
        } else if let Ok(home) = env::var("HOME") {
            dirs.push(PathBuf::from(home).join(".local/share/applications"));
        }
        if let Ok(data_dirs) = env::var("XDG_DATA_DIRS") {
            dirs.extend(data_dirs.split(':').map(|dir| PathBuf::from(dir).join("applications")));
        } else {
            dirs.push(PathBuf::from("/usr/share/applications"));
            dirs.push(PathBuf::from("/usr/local/share/applications"));
        }

        dirs.into_iter()
            .map(|dir| dir.join(app_id))
            .find(|path| path.is_file())
    }

    fn resolve_icon(icon: &str) -> Option<PathBuf> {
        let icon_path = PathBuf::from(icon);
        if icon_path.is_absolute() && icon_path.is_file() {
            return Some(icon_path);
        }

        let mut roots = Vec::<PathBuf>::new();
        if let Ok(home) = env::var("HOME") {
            roots.push(PathBuf::from(home).join(".local/share/icons"));
        }
        roots.push(PathBuf::from("/usr/share/pixmaps"));
        roots.push(PathBuf::from("/usr/share/icons"));
        roots.push(PathBuf::from("/usr/local/share/icons"));

        for root in roots {
            let stem = icon.trim_end_matches(".png").trim_end_matches(".svg");
            for extension in ["png", "svg"] {
                let candidates = [
                    root.join(format!("{stem}.{extension}")),
                    root.join("hicolor").join("256x256").join("apps").join(format!("{stem}.{extension}")),
                    root.join("hicolor").join("128x128").join("apps").join(format!("{stem}.{extension}")),
                    root.join("hicolor").join("64x64").join("apps").join(format!("{stem}.{extension}")),
                    root.join("hicolor").join("48x48").join("apps").join(format!("{stem}.{extension}")),
                    root.join("hicolor").join("scalable").join("apps").join(format!("{stem}.{extension}")),
                ];
                if let Some(path) = candidates.into_iter().find(|path| path.is_file()) {
                    return Some(path);
                }
            }
        }
        None
    }

    let icon = if file_path.ends_with(".desktop") {
        let mut desktop_path = PathBuf::from(&file_path);
        if !desktop_path.is_absolute() {
            desktop_path = desktop_icon_path(&file_path).unwrap_or(desktop_path);
        }
        icon_from_desktop_file(&desktop_path)
    } else {
        Some(file_path)
    };

    let Some(icon) = icon.and_then(|icon| resolve_icon(&icon)) else {
        return String::new();
    };
    let Ok(bytes) = fs::read(&icon) else {
        return String::new();
    };
    let mime_type = match icon.extension().and_then(|ext| ext.to_str()) {
        Some("svg") => "image/svg+xml",
        Some("jpg") | Some("jpeg") => "image/jpeg",
        _ => "image/png",
    };
    data_uri(&bytes, mime_type)
}
