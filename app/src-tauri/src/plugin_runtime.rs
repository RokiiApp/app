//! Rust side of the plugin runtime.
//!
//! Starts the shared Bun host when first needed and passes JSON messages between
//! it and the webview. It also fails pending requests if the host dies, and only
//! lets plugin files be loaded from the plugins folder, without symlinks.
//!
//! Set `ROKII_PLUGIN_TRACE=1` to print every message.
//!
//! Messages are described in resources/plugin-runtime/messages.ts, the whole
//! runtime in docs/PLUGIN_RUNTIME.md.

use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::path::{Component, Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{
    atomic::{AtomicU64, Ordering},
    mpsc, Mutex, MutexGuard,
};
use std::time::Duration;
use tauri::path::BaseDirectory;
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::oneshot;

/// Starts every protocol line, so that anything a plugin prints to stdout is only
/// logged. Same as in plugin-host.ts.
const MARKER: &str = "\u{1e}rokii:";
/// Applies to `start` and `stop` only: plugin code may run for as long as it needs.
const LIFECYCLE_TIMEOUT: Duration = Duration::from_secs(30);
static NEXT_ID: AtomicU64 = AtomicU64::new(1);

fn next_id() -> u64 {
    NEXT_ID.fetch_add(1, Ordering::Relaxed)
}

fn trace(direction: &str, message: &str) {
    if std::env::var_os("ROKII_PLUGIN_TRACE").is_some() {
        // Cut: results with icons are very long
        eprintln!("[Plugin trace] {direction} {message:.500}");
    }
}

struct Host {
    id: u64,
    child: Child,
    /// Lines are written by a dedicated thread, so that a busy host never blocks the UI thread.
    writer: mpsc::Sender<String>,
    /// Requests which still need a reply. Dropping the host fails all of them.
    waiting: HashMap<String, oneshot::Sender<Result<Value, String>>>,
}

impl Host {
    fn write(&self, message: &Value) -> Result<(), String> {
        let line = message.to_string();
        trace("->", &line);
        self.writer
            .send(line)
            .map_err(|_| "Bun host stdin closed".to_string())
    }
}

impl Drop for Host {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

pub struct PluginRuntimeState {
    app: AppHandle,
    host: Mutex<Option<Host>>,
}

impl PluginRuntimeState {
    pub fn new(app: AppHandle) -> Self {
        Self {
            app,
            host: Mutex::new(None),
        }
    }

    fn host(&self) -> MutexGuard<'_, Option<Host>> {
        self.host.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    /// Removes the host if it is dead, letting the webview recreate its workers.
    fn discard_host_if(&self, is_dead: impl FnOnce(&mut Host) -> bool) {
        let mut slot = self.host();
        let dead = if slot.as_mut().is_some_and(is_dead) {
            slot.take()
        } else {
            None
        };
        drop(slot);

        if dead.is_some() {
            eprintln!("Bun host exited");
            emit(&self.app, json!({ "type": "exit" }));
        }
    }

    fn spawn_host(&self) -> Result<Host, String> {
        let id = next_id();

        let mut command = Command::new(self.resolve_bun()?);
        command
            .arg("run")
            .arg(self.resolve_host()?)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .env_clear()
            .env("NO_COLOR", "1");

        for key in [
            "PATH",
            "HOME",
            "USER",
            "LANG",
            "LC_ALL",
            "TMPDIR",
            "XDG_CONFIG_HOME",
            "XDG_DATA_HOME",
            "XDG_CACHE_HOME",
            // Needed to open GUI applications and to reach desktop services
            "DISPLAY",
            "WAYLAND_DISPLAY",
            "XAUTHORITY",
            "XDG_RUNTIME_DIR",
            "XDG_SESSION_TYPE",
            "XDG_CURRENT_DESKTOP",
            "DBUS_SESSION_BUS_ADDRESS",
        ] {
            if let Some(value) = std::env::var_os(key) {
                command.env(key, value);
            }
        }

        let mut child = command
            .spawn()
            .map_err(|e| format!("spawn Bun host: {e}"))?;

        let mut stdin = child.stdin.take().ok_or("Bun stdin unavailable")?;
        let stdout = child.stdout.take().ok_or("Bun stdout unavailable")?;
        let stderr = child.stderr.take();

        let (writer, lines) = mpsc::channel::<String>();
        std::thread::spawn(move || {
            for line in lines {
                if let Err(error) = writeln!(stdin, "{line}").and_then(|_| stdin.flush()) {
                    eprintln!("Bun stdin write error: {error}");
                    break;
                }
            }
        });

        let app = self.app.clone();
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).split(b'\n') {
                match line {
                    Ok(line) => handle_stdout_line(&app, &String::from_utf8_lossy(&line)),
                    Err(error) => {
                        eprintln!("Bun stdout read error: {error}");
                        break;
                    }
                }
            }
            app.state::<PluginRuntimeState>()
                .discard_host_if(|host| host.id == id);
        });

        if let Some(stderr) = stderr {
            std::thread::spawn(move || {
                for line in BufReader::new(stderr).lines().map_while(Result::ok) {
                    eprintln!("[Bun host] {line}");
                }
            });
        }

        Ok(Host {
            id,
            child,
            writer,
            waiting: HashMap::new(),
        })
    }

    fn resolve_bun(&self) -> Result<PathBuf, String> {
        // Tauri installs `externalBin` sidecars next to the application executable
        let sidecar = std::env::current_exe()
            .map_err(|e| e.to_string())?
            .with_file_name("rokii-bun");

        if sidecar.exists() {
            return Ok(sidecar);
        }

        if cfg!(debug_assertions) {
            return Ok(PathBuf::from("bun"));
        }

        Err(format!("Bun runtime not found at {}", sidecar.display()))
    }

    fn resolve_host(&self) -> Result<PathBuf, String> {
        // Resources keep their path relative to `src-tauri`
        const HOST: &str = "resources/plugin-runtime/plugin-host.ts";

        let resource = self
            .app
            .path()
            .resolve(HOST, BaseDirectory::Resource)
            .map_err(|e| e.to_string())?;

        if resource.exists() {
            return Ok(resource);
        }

        Err(format!("Plugin host not found at {}", resource.display()))
    }

    /// Sends a message to the host, starting it if needed, and waits for its reply.
    async fn request(&self, mut message: Value) -> Result<Value, String> {
        let id = next_id().to_string();
        message["id"] = json!(id);
        let (sender, receiver) = oneshot::channel();

        self.discard_host_if(|host| !matches!(host.child.try_wait(), Ok(None)));
        {
            let mut slot = self.host();
            let host = match slot.as_mut() {
                Some(host) => host,
                None => slot.insert(self.spawn_host()?),
            };
            host.waiting.insert(id.clone(), sender);
            host.write(&message)?;
        }

        let kind = message["type"].as_str().unwrap_or_default();
        let reply = if matches!(kind, "start" | "stop") {
            match tokio::time::timeout(LIFECYCLE_TIMEOUT, receiver).await {
                Ok(reply) => reply,
                Err(_) => {
                    if let Some(host) = self.host().as_mut() {
                        host.waiting.remove(&id);
                    }
                    return Err(format!("Plugin runtime request timed out: {kind}"));
                }
            }
        } else {
            receiver.await
        };
        reply.map_err(|_| "Bun host exited".to_string())?
    }

    /// Completes the request which a `reply` answers.
    fn resolve(&self, reply: Value) {
        let Some(id) = reply["id"].as_str() else {
            return;
        };
        let Some(sender) = self.host().as_mut().and_then(|host| host.waiting.remove(id)) else {
            return;
        };
        let _ = sender.send(match reply["error"].as_str() {
            Some(error) => Err(error.to_owned()),
            None => Ok(reply["result"].clone()),
        });
    }
}

fn emit(app: &AppHandle, message: Value) {
    let _ = app.emit("rokii:plugin-runtime", message);
}

/// Splits a stdout line into plugin output and the protocol message that may follow it.
fn split_protocol_line(line: &str) -> (&str, Option<&str>) {
    match line.split_once(MARKER) {
        Some((output, message)) => (output, Some(message)),
        None => (line, None),
    }
}

fn handle_stdout_line(app: &AppHandle, line: &str) {
    let (output, message) = split_protocol_line(line);
    if !output.is_empty() {
        eprintln!("[Plugin output] {output}");
    }
    let Some(line) = message else { return };
    trace("<-", line);

    let Ok(message) = serde_json::from_str::<Value>(line) else {
        eprintln!("Malformed Bun host JSON: {line}");
        return;
    };

    match message["type"].as_str() {
        Some("reply") => app.state::<PluginRuntimeState>().resolve(message),
        Some("request" | "exit") => emit(app, message),
        _ => eprintln!("Unknown Bun host message: {line}"),
    }
}

/// Validates that `path` is a real file or folder inside the plugins folder, without symlinks.
fn resolve_plugin_path(plugins_dir: &Path, path: &str) -> Result<PathBuf, String> {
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

fn plugins_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("plugins"))
}

/// A command for a plugin. Resolves with the result of its reply.
#[tauri::command]
pub async fn plugin_runtime_request(
    app: AppHandle,
    state: tauri::State<'_, PluginRuntimeState>,
    mut message: Value,
) -> Result<Value, String> {
    match message["type"].as_str() {
        Some("start") => {
            let module_path = message["modulePath"]
                .as_str()
                .ok_or("Missing plugin worker path")?;
            let resolved = resolve_plugin_path(&plugins_dir(&app)?, module_path)?;
            message["modulePath"] = json!(resolved);
        }
        Some("stop" | "search" | "call" | "select") => {}
        _ => return Err(format!("Unsupported plugin runtime command: {}", message["type"])),
    }
    state.request(message).await
}

/// A `reply` or `event` for a request of a worker.
#[tauri::command]
pub fn plugin_runtime_answer(
    state: tauri::State<'_, PluginRuntimeState>,
    message: Value,
) -> Result<(), String> {
    if !matches!(message["type"].as_str(), Some("reply" | "event")) {
        return Err(format!("Unsupported plugin runtime answer: {}", message["type"]));
    }
    // Without a host, the worker which asked is gone
    match state.host().as_ref() {
        Some(host) => host.write(&message),
        None => Ok(()),
    }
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
    fn plugin_output_is_not_parsed_as_protocol() {
        let forged = r#"{"type":"request","id":"1"}"#;
        assert_eq!(split_protocol_line(forged), (forged, None));
        assert_eq!(split_protocol_line("partial \u{1e}rokii:{}"), ("partial ", Some("{}")));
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
