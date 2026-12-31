# Rokii architecture

Rokii is a launcher: a small window, opened with a hotkey, with a search bar and
a list of results. It is a [Tauri](https://tauri.app) app for Linux x86_64, with
a React frontend, a Rust backend and a Bun process which runs plugin code.

- [The big picture](#the-big-picture)
- [Repository layout](#repository-layout)
- [Frontend](#frontend)
- [Rust backend](#rust-backend)
- [Plugin runtime](#plugin-runtime)
- [Plugin management](#plugin-management)
- [Data and trust](#data-and-trust)

Related pages: [PLUGIN_RUNTIME.md](PLUGIN_RUNTIME.md) (messages and debugging),
[BUN_PLUGIN_RUNTIME.md](BUN_PLUGIN_RUNTIME.md) (detailed plugin reference),
[THEMES.md](THEMES.md) and the
[plugin API guide](../../packages/api/README.md).

## The big picture

Three processes do the work:

```mermaid
flowchart LR
    user(["User"])

    subgraph tauri["Rokii process (Tauri)"]
        web["Webview<br/>React UI, app logic<br/>and plugin apps"]
        rust["Rust backend<br/>OS access, host process,<br/>secrets"]
    end

    subgraph bun["Bun host process"]
        workers["One worker thread<br/>per plugin"]
    end

    os["Linux desktop<br/>.desktop files, keyring,<br/>tray, shell"]
    disk[("App data folder<br/>installed plugins")]
    net["plugin index<br/>GitHub releases"]

    user -->|hotkey, typing| web
    web <-->|Tauri IPC| rust
    rust <-->|"JSON lines over stdin/stdout"| workers
    web --> os
    rust --> os
    web --> disk
    rust --> disk
    web -->|HTTPS| net
```

Most of the application logic is in the webview: searching, navigation,
settings and plugin management. It reaches the system through Tauri plugins
(files, HTTP, shell, shortcuts...) and a few Rust commands. Rust stays small.

## Repository layout

A pnpm and Turborepo monorepo.

| Folder | Content |
|---|---|
| `app/src` | Frontend: React and TypeScript |
| `app/src-tauri` | Rust backend and the Bun host scripts (`resources/plugin-runtime`) |
| `packages/api` | `@rokii/api`: what plugins use to talk to Rokii |
| `packages/build` | `@rokii/build`: the `rokii-build` command which bundles plugins (Vite) |
| `packages/ui` | `@rokii/ui`: search bar, result lists and other components |
| `packages/utils` | `@rokii/utils`: small helpers (`search`, `memoize`) |

Plugins live in [RokiiApp/extensions](https://github.com/RokiiApp/extensions), and use the published
packages.

```mermaid
flowchart BT
    api["@rokii/api"]
    ui["@rokii/ui"]
    build["@rokii/build"]
    app["app"]

    app --> api
    app --> ui
```

## Frontend

### Components

```mermaid
flowchart TB
    entry["index.ts<br/>starts the services and the UI"]

    subgraph views["Views: main/ and routes/"]
        home["Home<br/>search and results"]
        extapp["ExtensionApp<br/>a plugin screen"]
        pages["Settings and<br/>Extensions pages"]
    end

    subgraph state["Zustand stores"]
        input["InputStore<br/>search term"]
        results["GlobalResultsStore<br/>listed results"]
        nav["NavigationStore<br/>open plugin apps"]
        settings["rokii-settings and<br/>ExtensionSettingsStore<br/>(persisted)"]
    end

    subgraph sources["Result sources"]
        core["extensions/core<br/>Rokii actions"]
        indexer["AppsIndexer<br/>installed apps"]
        repo["PluginRepository<br/>loaded plugins"]
    end

    subgraph services["Other services"]
        wm["WindowManager<br/>window and hotkey"]
        tray["tray"]
        updater["AutoUpdater<br/>app updates"]
        runtime["plugin-runtime/<br/>bridge to plugins"]
    end

    entry --> views
    entry --> services
    home --> input
    home --> results
    sources --> results
    extapp --> nav
    extapp --> repo
    pages --> settings
    repo --> runtime
    repo --> settings
```

### Startup

[`index.ts`](../src/index.ts) renders the UI without waiting for plugins:

1. Index the installed apps.
2. Listen to the plugin channels (`startPluginRuntime`).
3. Load the installed plugins and watch their folder (`pluginRepository`).
4. Start the plugin updater, now and every 12 hours.
5. Check for a new Rokii version.

### Navigation

Settings and Extensions are hash routes. Plugin apps are a stack on top of the
home list. Escape goes back one step.

```mermaid
stateDiagram-v2
    [*] --> Home
    Home --> PluginApp: select an item with "open"
    PluginApp --> PluginApp: apps.open
    PluginApp --> Home: Escape or apps.close on the last app
    Home --> Settings: Open Settings
    Home --> Extensions: Manage extensions
    Settings --> Home: Escape or Back
    Extensions --> Home: Escape or Back
```

### How a search works

On every change of the term,
[`useHomeResults`](../src/main/hooks/useHomeResults.ts) clears the list and asks
every source again.

```mermaid
sequenceDiagram
    actor U as User
    participant H as Home
    participant S as useHomeResults
    participant R as GlobalResultsStore
    participant P as Plugin workers

    U->>H: types a term
    H->>S: InputStore changes
    S->>R: clear
    S->>R: Rokii actions, installed apps
    S->>R: app launchers of each plugin (from the manifest)
    S->>P: search(term)
    P-->>R: results.show(items), as they are ready
    R-->>H: sorted results
    H->>H: filterResults(results, term)
    H-->>U: matches, then fallbacks
```

[`filterResults`](../src/entities/matching.ts) decides what is listed: matches
by title, keyword or source name, items with `alwaysShow`, and `fallback` items
at the end. Items are sorted by `order`. Results for an outdated term are
dropped.

Selecting a result
([`selectResult`](../src/entities/result.ts)) does one of these: opens a plugin
app, opens a Rokii page, or runs its action and hides the window.

### Window and hotkey

The window is frameless, transparent and always on top. It is shown and hidden,
not closed.

```mermaid
flowchart LR
    x11["X11: global shortcut<br/>(default Control+Space)"] --> toggle
    way["Wayland: desktop action<br/>runs rokii --toggle"] --> single["single-instance<br/>plugin"] --> toggle
    trayicon["Tray menu: Toggle"] --> toggle
    toggle["toggle_window<br/>(Rust)"] --> window["Show or hide<br/>the window"]
```

Wayland does not let apps register global shortcuts, so the user binds the
`--toggle` action of the desktop entry in their desktop settings.

## Rust backend

[`main.rs`](../src-tauri/src/main.rs) registers the Tauri plugins and these
commands:

| Command | File | Job |
|---|---|---|
| `toggle_window_visibility` | `toggle_window_visibility.rs` | Show or hide the window |
| `get_linux_session_type` | `linux_session.rs` | X11 or Wayland |
| `get_installed_apps` | `services/get_installed_apps.rs` | Read `.desktop` files |
| `get_file_icon` | `services/get_file_icon.rs` | App icon as a data URI |
| `open_app_by_id` | `services/open_app_by_id.rs` | Launch with `gtk-launch` |
| `open_devtools` | `services/open_devtools.rs` | Developer mode |
| `plugin_lifecycle_command` | `plugin_runtime/lifecycle.rs` | Start, stop and drive a worker |
| `plugin_worker_call` | `plugin_runtime/internal.rs` | Call a method of a worker |
| `plugin_reply` | `plugin_runtime/mod.rs` | Answer what a worker asked |
| `plugin_runtime_read_file` | `plugin_runtime/paths.rs` | Read a file of the plugins folder |
| `plugin_secret_setting_set` | `secrets.rs` | Save a secret setting |
| `plugin_secrets_clear` | `secrets.rs` | Forget the secrets of a plugin |
| `stt_transcribe`, `stt_stop`, `stt_stop_all` | `stt/mod.rs` | Speech to text |

Speech to text runs in Rust with [TinyASR](https://huggingface.co/TelegramMessenger/TinyASR).
It records with `parec`, `arecord` or `pw-record`, and downloads the model of a
language on first use, verified by its checksum. Audio never leaves the computer.

What the frontend may do through Tauri is listed in
[`capabilities/core.json`](../src-tauri/capabilities/core.json).

## Plugin runtime

### What a plugin is

An npm package named `@rokii-plugins/<id>`, with a `rokii` manifest in its
`package.json`. It has a worker, apps, or both.

```mermaid
flowchart LR
    pkg["package.json<br/>rokii manifest"]
    pkg --> worker["dist/worker.js<br/>search, start, methods"]
    pkg --> apps["dist/app-id.js and .css<br/>screens"]

    worker -->|runs in| bunw["Bun worker thread<br/>Bun and Node APIs, no DOM"]
    apps -->|runs in| webv["Rokii webview<br/>DOM, any UI library"]
```

### The pieces

```mermaid
flowchart LR
    subgraph web["Webview"]
        repo["PluginRepository<br/>load, reload, remove"]
        proxy["ExternalPluginProxy<br/>one per plugin"]
        life["lifecycle.ts"]
        inter["internal.ts"]
        apim["api/<br/>requests and capabilities"]
        rend["rendererBridge<br/>bridge of each app"]
        app["Plugin app"]
    end

    subgraph rs["Rust: plugin_runtime/"]
        mgr["host process<br/>and routing"]
        sec["secrets.rs"]
    end

    subgraph host["Bun host: plugin-host.ts"]
        w1["plugin-worker.ts<br/>plugin A"]
        w2["plugin-worker.ts<br/>plugin B"]
    end

    repo --> proxy
    proxy --> life
    proxy -->|imports from a blob URL| app
    app --> rend
    rend --> apim
    rend --> inter
    life <--> mgr
    inter <--> mgr
    apim <--> mgr
    mgr <-->|stdin/stdout| host
    mgr --> sec
    sec --> ring[("OS keyring")]
```

| Part | Job |
|---|---|
| [`repository.ts`](../src/services/plugins/repository.ts) | Keeps the loaded plugins in step with the plugins folder |
| [`ExternalPluginProxy.ts`](../src/services/plugin-runtime/ExternalPluginProxy.ts) | Starts, restarts and stops one worker, loads its apps |
| [`plugin_runtime/`](../src-tauri/src/plugin_runtime/) | Starts the Bun host when first needed, routes messages, checks paths |
| [`plugin-host.ts`](../src-tauri/resources/plugin-runtime/plugin-host.ts) | Starts and stops worker threads, passes messages. Runs no plugin code |
| [`plugin-worker.ts`](../src-tauri/resources/plugin-runtime/plugin-worker.ts) | Imports the plugin and provides its `__rokiiBridge` |
| [`rendererBridge.ts`](../src/services/plugin-runtime/rendererBridge.ts) | The `__rokiiBridge` of each app |

Bun is bundled with Rokii as the `rokii-bun` sidecar, pinned by
[`download-bun.mjs`](../scripts/download-bun.mjs).

### Three kinds of communication

All messages travel the same chain, but they serve three different purposes:

| Kind | Who starts it | What it is for | Messages |
|---|---|---|---|
| [1. Rokii commands](#1-rokii-commands-lifecycle-and-events) | Rokii | Run the plugin: create its worker, ask for results | `start`, `stop`, `search`, `select`, `exit` |
| [2. Plugin internal calls](#2-plugin-internal-calls-app-and-worker) | The plugin | Its apps and its worker talking to each other | `callWorker`, `callApp` |
| [3. Rokii API](#3-rokii-api-the-plugin-calls-rokii) | The plugin | Use what Rokii offers | capabilities, `results.*`, `secrets.*` |

```mermaid
flowchart LR
    rokii["Rokii"]
    subgraph plugin["One plugin"]
        app["App<br/>(webview)"]
        worker["Worker<br/>(Bun)"]
    end

    rokii -->|"1. commands"| worker
    app <-->|"2. internal calls"| worker
    app -->|"3. API"| rokii
    worker -->|"3. API"| rokii
```

The arrows show who talks to whom. Physically, everything to or from a worker
goes through Rust and the Bun host:

```text
webview  <->  Rust  <->  Bun host  <->  worker
```

Messages are JSON, and each one says its `channel`: `lifecycle`, `internal` or
`api`. Every `reply` has the `channel` and `id` of what it answers.

Each channel has its own code at every step:

| | `lifecycle` | `internal` | `api` |
|---|---|---|---|
| Message types | [`protocol/lifecycle.ts`](../src-tauri/resources/plugin-runtime/protocol/lifecycle.ts) | [`protocol/internal.ts`](../src-tauri/resources/plugin-runtime/protocol/internal.ts) | [`protocol/api.ts`](../src-tauri/resources/plugin-runtime/protocol/api.ts) |
| Worker | [`worker/lifecycle.ts`](../src-tauri/resources/plugin-runtime/worker/lifecycle.ts) | [`worker/internal.ts`](../src-tauri/resources/plugin-runtime/worker/internal.ts) | [`worker/api.ts`](../src-tauri/resources/plugin-runtime/worker/api.ts) |
| Rust | [`lifecycle.rs`](../src-tauri/src/plugin_runtime/lifecycle.rs) | [`internal.rs`](../src-tauri/src/plugin_runtime/internal.rs) | [`api.rs`](../src-tauri/src/plugin_runtime/api.rs) |
| Webview | [`lifecycle.ts`](../src/services/plugin-runtime/lifecycle.ts) | [`internal.ts`](../src/services/plugin-runtime/internal.ts) | [`api/`](../src/services/plugin-runtime/api/) |
| Webview to Rust | `plugin_lifecycle_command` | `plugin_worker_call`, `plugin_reply` | `plugin_reply` |
| Rust to webview event | `rokii:plugin-lifecycle` | `rokii:plugin-internal` | `rokii:plugin-api` |

The transport is shared: the host process
([`mod.rs`](../src-tauri/src/plugin_runtime/mod.rs)), the Bun host, and pending
requests in [`worker/requests.ts`](../src-tauri/resources/plugin-runtime/worker/requests.ts)
and [`reply.ts`](../src/services/plugin-runtime/reply.ts).

### 1. Rokii commands: lifecycle and events

Plugin code does not send these. Rokii uses them to run the plugin.

| Message | Direction | Meaning | Handled by |
|---|---|---|---|
| `start` | Rokii to host | Create the worker, replacing any previous one | Bun host |
| `stop` | Rokii to host | Terminate the worker | Bun host |
| `search` | Rokii to worker | The term changed: call `search` | Worker |
| `select` | Rokii to worker | An item was selected: call its `onSelect` | Worker |
| `exit` | Host or Rust to Rokii | A worker, or the whole host, died | `PluginRepository` |

#### Creating and removing a worker

```mermaid
sequenceDiagram
    participant W as Webview
    participant R as Rust
    participant H as Bun host
    participant P as Worker

    W->>R: start (path, settings)
    R->>R: check the path, add secrets
    R->>H: start
    H->>P: new Worker
    P->>P: import dist/worker.js
    P-->>H: reply
    H-->>R: reply
    R-->>W: resolved
    P->>P: plugin.start(), not awaited

    W->>R: stop
    R->>H: stop
    H->>P: terminate
    H-->>R: reply
    R-->>W: resolved
```

#### Worker lifecycle

```mermaid
stateDiagram-v2
    [*] --> Starting: plugin loaded
    Starting --> Running: replies to start
    Starting --> Stopped: error, or 10 s timeout
    Running --> Starting: settings or files changed
    Running --> Crashed: worker or host dies
    Crashed --> Starting: up to 3 times a minute
    Crashed --> Stopped: keeps crashing
    Running --> [*]: plugin removed
```

#### Search and selection

```mermaid
sequenceDiagram
    participant W as Webview
    participant P as Worker

    W->>P: search (term)
    P-->>W: results.show (items)
    P-->>W: reply to search
    W->>P: select (callbackId)
    P->>P: onSelect()
    P-->>W: reply to select
```

`onSelect` functions cannot be sent: the worker keeps them, and the webview gets
an id which it sends back in `select`. `search` and `select` have no time limit.

### 2. Plugin internal calls: app and worker

The two halves of a plugin run in different processes and cannot call each other
directly. Rokii forwards the calls, which look like normal async functions.

| Direction | Plugin code | Travels as | Fails when |
|---|---|---|---|
| App to worker | `getWorker<typeof plugin>().name()` | `callWorker` | The method does not exist |
| Worker to app | `getApp<typeof methods>().name()` | `callApp` | No open app exposes it |

```mermaid
sequenceDiagram
    participant A as Plugin app
    participant W as Webview runtime
    participant P as Plugin worker

    Note over A,P: App to worker
    A->>W: getWorker().getTodos()
    W->>P: callWorker (through Rust and the host)
    P->>P: methods.getTodos()
    P-->>W: reply
    W-->>A: result

    Note over A,P: Worker to app
    A->>W: expose(methods)
    P->>W: callApp (through the host and Rust)
    W->>A: methods.confirm()
    A-->>W: result
    W-->>P: reply
```

A plugin can only reach its own apps and its own worker.

### 3. Rokii API: the plugin calls Rokii

Plugins call plain functions of `@rokii/api`. They all go through one object,
`__rokiiBridge`, which is different on each side:

```mermaid
flowchart TB
    subgraph w["In a worker"]
        wcode["toast.show()"] --> wbridge["__rokiiBridge<br/>sends a request message"]
    end
    subgraph a["In an app"]
        acode["toast.show()"] --> abridge["__rokiiBridge<br/>direct function call"]
    end
    wbridge -->|Bun host, Rust| handler["Capability handler<br/>in the webview"]
    abridge --> handler
```

| API | Available in | Answered by |
|---|---|---|
| Capabilities: `apps`, `clipboard`, `launcher`, `shell`, `system`, `toast` | Workers and apps | Webview, `api/capabilities/` |
| Search results: `results.show`, `results.remove` | Worker, during `search` | Webview, `api/` |
| `secrets` | Workers | Rust, never reaches the webview |
| `settings.get()` | Workers and apps | No message: read locally |

Capabilities are typed in
[`protocol.ts`](../../packages/api/src/shared/protocol.ts). Some send `event`
messages before their `reply`, as `shell.run` does with output:

```mermaid
sequenceDiagram
    participant P as Worker
    participant H as Bun host
    participant R as Rust
    participant W as Webview

    P->>H: request shell.run
    H->>R: request
    R->>W: event rokii:plugin-api
    W->>W: run the command
    loop each piece of output
        W->>R: event
        R->>H: event
        H->>P: onStdout / onStderr
    end
    W->>R: reply (exit code)
    R->>H: reply
    H->>P: reply
```

Protocol lines on stdout start with a marker, so anything else a plugin prints
is only logged.

## Plugin management

Installed plugins are the folders of `<appdata>/app.rokii.dev/plugins/`. There
is no other registry.

```mermaid
flowchart LR
    store["Store<br/>index.json and GitHub releases"]
    page["Extensions page"]
    upd["Plugin updater"]
    dev["rokii-build dev<br/>(your source code)"]
    folder[("plugins folder")]
    watch["watcher"]
    repo["PluginRepository"]

    store --> page
    store --> upd
    page -->|install, update, uninstall| folder
    upd -->|update| folder
    dev -->|copy| folder
    folder --> watch
    watch -->|reconcile| repo
    repo -->|loadPlugin| folder
```

Every change on disk goes through the same path, so installing, updating and
developing a plugin all reload it the same way.
[`loadPlugin`](../src/services/plugins/loadPlugin.ts) rejects a plugin whose
package name does not match its folder, whose API version is not supported or
whose manifest is invalid.

A plugin with `"private": true` is shown as being developed and is not replaced
by a published version. `rokii-build dev` sets it on the copy it makes.

The store is the index which [RokiiApp/extensions](https://github.com/RokiiApp/extensions) publishes
when a plugin is released ([`store.ts`](../src/services/plugins/store.ts)). Rokii only extracts a
bundle whose SHA-256 is the one of the index.

## Third-party notices

[`generate-notices.mjs`](../scripts/generate-notices.mjs) runs before each release
build. It collects the licenses of the Rust crates, the npm packages and Bun into
`resources/licenses/`, which is shipped with the app. Anything added by other
means, such as a downloaded model, goes in `OTHER-NOTICES.txt` by hand.

## Data and trust

| Data | Where |
|---|---|
| Rokii settings | Webview `localStorage`, key `rokii-settings` |
| Plugin settings | Webview `localStorage`, key `extension-settings` |
| Plugin secrets | OS keyring, one entry per plugin |
| Installed plugins | `<appdata>/app.rokii.dev/plugins/` |
| Speech models | `<appdata>/app.rokii.dev/stt/` |

**Plugins are fully trusted.** Their apps run in the main webview and their
workers have the access of the user. Separate workers give stability, not
security. The checks on paths and plugin names keep plugins apart in the API,
they are not a sandbox.

Secrets never go back to the webview: Rust answers `secrets.*` requests of
workers itself, and adds secret settings to the `start` message.
