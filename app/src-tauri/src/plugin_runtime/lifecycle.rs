//! Lifecycle channel: Rokii runs the plugin. Crashes are reported with `exit`.

use super::paths::{is_file_of_plugin, plugins_dir, resolve_plugin_path};
use super::PluginRuntimeState;
use crate::secrets;
use serde_json::{json, Value};
use tauri::AppHandle;

pub(super) const CHANNEL: &str = "lifecycle";
/// Webview event of this channel
pub(super) const EVENT: &str = "rokii:plugin-lifecycle";

/// Replaces the markers which the webview keeps for secret settings with their
/// values. Returns whether the message now holds any.
async fn add_secret_settings(app: &AppHandle, message: &mut Value) -> Result<bool, String> {
    let ids: Vec<String> = serde_json::from_value(message["secretSettings"].take()).unwrap_or_default();
    let plugin = message["pluginName"].as_str().unwrap_or_default().to_owned();
    let Some(settings) = message["settings"].as_object_mut() else {
        return Ok(false);
    };

    // Without a marker, nothing was saved: no reason to open the keyring
    let is_saved = ids
        .iter()
        .any(|id| settings.get(id).and_then(Value::as_u64).is_some_and(|marker| marker > 0));
    if !is_saved {
        settings.extend(ids.into_iter().map(|id| (id, json!(""))));
        return Ok(false);
    }

    let app = app.clone();
    let values = tauri::async_runtime::spawn_blocking(move || secrets::read_settings(&app, &plugin, &ids))
        .await
        .map_err(|e| e.to_string())?;
    settings.extend(values);
    Ok(true)
}

/// `start`, `stop`, `search` or `select`. Resolves with the result of its reply.
#[tauri::command]
pub async fn plugin_lifecycle_command(
    app: AppHandle,
    state: tauri::State<'_, PluginRuntimeState>,
    mut message: Value,
) -> Result<Value, String> {
    let mut redact = false;
    match message["type"].as_str() {
        Some("start") => {
            let module_path = message["modulePath"]
                .as_str()
                .ok_or("Missing plugin worker path")?;
            let plugins = plugins_dir(&app)?;
            let resolved = resolve_plugin_path(&plugins, module_path)?;
            let plugin_name = message["pluginName"].as_str().ok_or("Missing plugin name")?;
            if !is_file_of_plugin(&plugins, &resolved, plugin_name) {
                return Err(format!("The worker does not belong to the plugin {plugin_name}"));
            }
            message["modulePath"] = json!(resolved);
            // Only after checking that the worker belongs to the plugin
            redact = add_secret_settings(&app, &mut message).await?;
        }
        Some("stop" | "search" | "select") => {}
        _ => return Err(format!("Unsupported lifecycle command: {}", message["type"])),
    }
    message["channel"] = json!(CHANNEL);
    state.request(message, redact).await
}
