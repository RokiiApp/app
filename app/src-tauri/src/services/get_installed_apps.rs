use tauri::AppHandle;
#[cfg(target_os = "windows")]
use tauri_plugin_shell::ShellExt;

#[tauri::command(async)]
pub async fn get_installed_apps(app: AppHandle) -> String {
    #[cfg(target_os = "windows")]
    {
        let result = app
            .shell()
            .command("powershell.exe")
            .args(["$startApps = Get-StartApps; foreach($startApp in $startApps) { echo $startApp.Name; echo $startApp.AppId }"])
            .output()
            .await
            .unwrap();
        return String::from_utf8(result.stdout).expect("error");
    }

    #[cfg(target_os = "linux")]
    {
        use std::{env, fs, path::PathBuf};
        let _ = app;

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

        let mut apps = Vec::<String>::new();
        for dir in dirs {
            let Ok(entries) = fs::read_dir(dir) else {
                continue;
            };
            for entry in entries.flatten() {
                let path = entry.path();
                if path.extension().and_then(|ext| ext.to_str()) != Some("desktop") {
                    continue;
                }
                let Ok(contents) = fs::read_to_string(&path) else {
                    continue;
                };
                if contents.lines().any(|line| line == "NoDisplay=true" || line == "Hidden=true") {
                    continue;
                }
                let name = contents
                    .lines()
                    .find_map(|line| line.strip_prefix("Name="))
                    .map(str::trim)
                    .filter(|name| !name.is_empty());
                if let (Some(name), Some(file_name)) = (name, path.file_name().and_then(|name| name.to_str())) {
                    apps.push(format!("{name}\n{file_name}\n"));
                }
            }
        }

        apps.sort();
        apps.dedup();
        return apps.concat();
    }
}
