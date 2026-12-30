//! Secret storage for plugin workers, in the OS keyring.
//!
//! Each plugin has one keyring entry, holding its secrets as a JSON object. Requests
//! of workers are answered in Rust, without going through the webview. This keeps
//! plugins apart in the API, but a hostile plugin runs as the user and can read the
//! keyring too.
//!
//! Windows limits an entry to 2560 bytes, so that is all a plugin can keep there.

use keyring::{Entry, Error};
use serde_json::{json, Map, Value};
use std::sync::Mutex;
use tauri::AppHandle;

/// Keeps the secret settings apart from the keys a worker chooses.
const SETTING_PREFIX: &str = "setting:";

/// Entries are read, changed and written as a whole, which must not overlap.
static LOCK: Mutex<()> = Mutex::new(());

pub type Secrets = Map<String, Value>;

fn keyring_error(error: Error) -> String {
    format!("OS keyring unavailable: {error}")
}

/// Runs `task` with the secrets of a plugin, saving them if it changes them.
///
/// Blocking: the keyring may wait for the user to unlock it.
fn with_secrets<T>(
    service: &str,
    plugin: &str,
    task: impl FnOnce(&mut Secrets) -> Result<T, String>,
) -> Result<T, String> {
    let _lock = LOCK.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
    let entry = Entry::new(service, plugin).map_err(keyring_error)?;

    let saved: Secrets = match entry.get_secret() {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(|e| format!("Invalid secrets: {e}"))?,
        Err(Error::NoEntry) => Secrets::new(),
        Err(error) => return Err(keyring_error(error)),
    };

    let mut secrets = saved.clone();
    let result = task(&mut secrets)?;

    if secrets != saved {
        if secrets.is_empty() {
            entry.delete_credential().map_err(keyring_error)?;
        } else {
            let bytes = Value::Object(secrets).to_string().into_bytes();
            entry.set_secret(&bytes).map_err(keyring_error)?;
        }
    }
    Ok(result)
}

/// Runs a `secrets.*` method of a worker.
fn execute(secrets: &mut Secrets, method: &str, args: &Value) -> Result<Value, String> {
    let arg = |index: usize| args[index].as_str().ok_or("Secrets take strings only");
    match method {
        "secrets.get" => return Ok(secrets.get(arg(0)?).cloned().unwrap_or_default()),
        "secrets.set" => {
            secrets.insert(arg(0)?.into(), arg(1)?.into());
        }
        "secrets.delete" => {
            secrets.remove(arg(0)?);
        }
        _ => return Err(format!("Unknown secrets method: {method}")),
    }
    Ok(Value::Null)
}

/// The `reply` to a `secrets.*` request of a worker. The host sets its `pluginName`.
pub fn answer(app: &AppHandle, request: &Value) -> Value {
    let plugin = request["pluginName"].as_str().unwrap_or_default();
    let method = request["method"].as_str().unwrap_or_default();
    let result = with_secrets(&app.config().identifier, plugin, |secrets| execute(secrets, method, &request["args"]));

    let mut reply = json!({ "channel": "api", "type": "reply", "id": request["id"], "pluginName": plugin });
    match result {
        Ok(result) => reply["result"] = result,
        Err(error) => reply["error"] = json!(error),
    }
    reply
}

/// The values of secret settings, `''` for those which cannot be read.
pub fn read_settings(app: &AppHandle, plugin: &str, ids: &[String]) -> Vec<(String, Value)> {
    let secrets = with_secrets(&app.config().identifier, plugin, |secrets| Ok(secrets.clone())).unwrap_or_else(|error| {
        eprintln!("Failed to read secret settings: {error}");
        Secrets::new()
    });
    ids.iter()
        .map(|id| {
            let value = secrets.get(&format!("{SETTING_PREFIX}{id}")).cloned();
            (id.clone(), value.unwrap_or_else(|| json!("")))
        })
        .collect()
}

/// Saves a secret setting of a plugin, or forgets it when the value is empty.
/// There is no command to read it back.
#[tauri::command]
pub async fn plugin_secret_setting_set(
    app: AppHandle,
    plugin_name: String,
    setting_id: String,
    value: String,
) -> Result<(), String> {
    let key = format!("{SETTING_PREFIX}{setting_id}");
    tauri::async_runtime::spawn_blocking(move || {
        with_secrets(&app.config().identifier, &plugin_name, |secrets| {
            if value.is_empty() {
                secrets.remove(&key);
            } else {
                secrets.insert(key, value.into());
            }
            Ok(())
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Forgets the secrets of an uninstalled plugin.
#[tauri::command]
pub async fn plugin_secrets_clear(app: AppHandle, plugin_name: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        with_secrets(&app.config().identifier, &plugin_name, |secrets| {
            secrets.clear();
            Ok(())
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn workers_set_get_and_delete_secrets() {
        let mut secrets = Secrets::new();
        let mut run = |method, args| execute(&mut secrets, method, &args);

        assert_eq!(run("secrets.get", json!(["token"])).unwrap(), Value::Null);
        run("secrets.set", json!(["token", "abc"])).unwrap();
        assert_eq!(run("secrets.get", json!(["token"])).unwrap(), json!("abc"));
        run("secrets.delete", json!(["token"])).unwrap();
        assert_eq!(run("secrets.get", json!(["token"])).unwrap(), Value::Null);

        assert!(run("secrets.set", json!(["token", 1])).is_err());
        assert!(run("secrets.list", json!([])).is_err());
    }

    /// Writes to the real keyring, under a throwaway name: `cargo test -- --ignored`
    #[test]
    #[ignore]
    fn the_keyring_keeps_the_secrets_of_each_plugin() {
        let service = format!("app.rokii.test-{}", std::process::id());
        let get = |plugin| with_secrets(&service, plugin, |secrets| Ok(secrets.get("token").cloned()));
        let set = |plugin, value: &str| {
            with_secrets(&service, plugin, |secrets| {
                secrets.insert("token".into(), value.into());
                Ok(())
            })
        };
        let clear = |plugin| {
            with_secrets(&service, plugin, |secrets| {
                secrets.clear();
                Ok(())
            })
        };

        set("a", "of-a").unwrap();
        set("b", "of-b").unwrap();
        let saved = (get("a"), get("b"));
        clear("a").unwrap();
        let cleared = (get("a"), get("b"));
        clear("b").unwrap();

        assert_eq!(saved, (Ok(Some(json!("of-a"))), Ok(Some(json!("of-b")))));
        assert_eq!(cleared, (Ok(None), Ok(Some(json!("of-b")))));
    }
}
