//! API channel: a plugin uses what Rokii offers. Requests of workers go to the
//! webview, except for secrets, which are answered here.

use super::{emit, trace, PluginRuntimeState};
use crate::secrets;
use serde_json::Value;
use tauri::{AppHandle, Manager};

pub(super) const CHANNEL: &str = "api";
/// Webview event of this channel
pub(super) const EVENT: &str = "rokii:plugin-api";

/// Handles a `request` of a worker, given as the `line` it came in.
pub(super) fn handle_request(app: &AppHandle, line: &str, message: Value) {
    // Answered here, so that secrets never reach the webview
    if message["method"].as_str().is_some_and(|method| method.starts_with("secrets.")) {
        trace("<-", "<redacted>");
        let app = app.clone();
        tauri::async_runtime::spawn_blocking(move || {
            let reply = secrets::answer(&app, &message);
            app.state::<PluginRuntimeState>().answer(&reply, true);
        });
        return;
    }
    trace("<-", line);
    emit(app, EVENT, message);
}
