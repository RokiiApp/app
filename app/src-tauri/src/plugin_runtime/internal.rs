//! Internal channel: the apps and the worker of one plugin talk to each other.

use super::PluginRuntimeState;
use serde_json::{json, Value};

pub(super) const CHANNEL: &str = "internal";
/// Webview event of this channel, for the `callApp` messages of workers
pub(super) const EVENT: &str = "rokii:plugin-internal";

/// An app calls a method of its worker. Resolves with what it returns.
#[tauri::command]
pub async fn plugin_worker_call(
    state: tauri::State<'_, PluginRuntimeState>,
    mut message: Value,
) -> Result<Value, String> {
    if message["type"] != "callWorker" {
        return Err(format!("Unsupported internal call: {}", message["type"]));
    }
    message["channel"] = json!(CHANNEL);
    state.request(message, false).await
}
