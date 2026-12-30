//! Plugin files are only loaded from the plugins folder, without symlinks.

use std::path::{Component, Path, PathBuf};
use tauri::{AppHandle, Manager};

/// Validates that `path` is a real file or folder inside the plugins folder, without symlinks.
pub(super) fn resolve_plugin_path(plugins_dir: &Path, path: &str) -> Result<PathBuf, String> {
    let target = Path::new(path);
    let relative = target
        .strip_prefix(plugins_dir)
        .map_err(|_| "Plugin file path is outside the plugins directory")?;

    let mut current = plugins_dir.to_path_buf();
    for component in relative.components() {
        let Component::Normal(part) = component else {
            return Err("Plugin file path is outside the plugins directory".into());
        };
        current.push(part);
        let metadata = std::fs::symlink_metadata(&current).map_err(|e| e.to_string())?;
        if metadata.file_type().is_symlink() {
            return Err("Refusing to follow plugin symlink".into());
        }
    }
    Ok(current)
}

pub(super) fn plugins_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("plugins"))
}

/// Whether `path` is a file of the plugin, whose name gives access to its secrets.
pub(super) fn is_file_of_plugin(plugins_dir: &Path, path: &Path, plugin_name: &str) -> bool {
    let Ok(relative) = path.strip_prefix(plugins_dir) else {
        return false;
    };
    let mut components = relative.components();
    components.next() == Some(Component::Normal(plugin_name.as_ref())) && components.next().is_some()
}

#[tauri::command]
pub fn plugin_runtime_read_file(app: AppHandle, path: String) -> Result<String, String> {
    let resolved = resolve_plugin_path(&plugins_dir(&app)?, &path)?;
    std::fs::read_to_string(resolved).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_worker_only_runs_under_the_name_of_its_plugin() {
        let plugins = Path::new("/data/plugins");
        let worker = plugins.join("a/dist/worker.js");
        assert!(is_file_of_plugin(plugins, &worker, "a"));
        assert!(!is_file_of_plugin(plugins, &worker, "b"));
        assert!(!is_file_of_plugin(plugins, &worker, "a/dist"));
        assert!(!is_file_of_plugin(plugins, &plugins.join("a"), "a"));
    }

    #[test]
    fn plugin_paths_cannot_leave_the_plugins_folder() {
        let root = std::env::temp_dir().join(format!("rokii-paths-{}", std::process::id()));
        let plugins = root.join("plugins");
        std::fs::create_dir_all(plugins.join("a/dist")).unwrap();
        std::fs::write(plugins.join("a/dist/worker.js"), "").unwrap();
        std::fs::write(root.join("outside.js"), "").unwrap();

        let resolve = |path: PathBuf| resolve_plugin_path(&plugins, path.to_str().unwrap());
        assert!(resolve(plugins.join("a/dist/worker.js")).is_ok());
        assert!(resolve(root.join("outside.js")).is_err());
        assert!(resolve(plugins.join("a/../../outside.js")).is_err());

        std::os::unix::fs::symlink(root.join("outside.js"), plugins.join("a/link.js")).unwrap();
        std::os::unix::fs::symlink(plugins.join("a"), plugins.join("b")).unwrap();
        assert!(resolve(plugins.join("a/link.js")).is_err());
        assert!(resolve(plugins.join("b/dist/worker.js")).is_err());

        std::fs::remove_dir_all(root).unwrap();
    }
}
