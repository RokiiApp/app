use tauri::AppHandle;
use tauri_plugin_shell::ShellExt;

#[tauri::command(async)]
pub async fn open_app_by_id(app: AppHandle, app_id: String) {
    app.shell()
        .command("gtk-launch")
        .args([app_id])
        .output()
        .await
        .expect("failed to execute process");
}
