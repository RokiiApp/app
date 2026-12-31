# Bun Plugin Runtime

For the message flow and debugging, start with
[PLUGIN_RUNTIME.md](PLUGIN_RUNTIME.md). This page is the detailed reference.

## Purpose

External Rokii plugins are configured via a `rokii` manifest in
`package.json` and have **two optional environments**:

1. **Renderer environment (`dist/<app-id>.js`, optional)**
   - Runs in the trusted main Tauri webview.
   - An extension can provide several apps ("different pages / screens"),
     each one built as its own bundle
   - Plugin apps render directly into a host-provided DOM `container` element.
   - Framework-agnostic: plugins bundle their own UI library (React, Svelte, Solid, Vue, vanilla JS, etc.) with no `mount()`, no import maps, and no `globalThis` patching.
   - Imports `@rokii/api/renderer`, and can call its worker.

2. **Worker environment (`dist/worker.js`, optional)**
   - Runs in a Bun worker thread.
   - There is one isolated worker per extension.
   - Performs plugin logic, native operations, process/network/filesystem work,
     long-running initialization, and async initialization.
   - Uses Bun/Node APIs directly.
   - Imports `@rokii/api/worker`, and can call its open apps.

A plugin can be **renderer-only** (no Bun worker ever spawned), **worker-only**
(no app bundle loaded), or **both**. At least one entry point is required.

The worker thread can be used to dynamically modify the own extension displayed entries
in the app home. For example, hidding results if no login has been performed.
Plugins with only apps and no worker will be displayed based on the manifest,
thus the manifest will provide some extra fields to ensure some UI details can be changed.

Rokii only supports Linux x86_64.

## Trust model

**Plugins are fully trusted.** They are open source and reviewed by Rokii
maintainers, and that review is the only protection. The runtime is not a
sandbox:

- Plugin frontend code runs in the main webview.
- Workers have the full filesystem, network and process access of the user.
- Workers can ask the webview to run shell commands.

Workers have no direct access to Tauri IPC: they reach Rokii APIs through host
RPC. This keeps the API surface explicit, it does not contain a hostile plugin.
The separation between workers is for stability, not security.

## Architecture

```text
Trusted main Tauri webview
  |
  | React frontend bundle
  | plugin bridge
  v
Trusted Rust process manager
  |
  | JSON-lines stdin/stdout
  v
One shared Bun host process
  |
  | postMessage
  +-- Bun worker/plugin A
  +-- Bun worker/plugin B
  +-- Bun worker/plugin C
```

The frontend bundle is loaded from the plugin appdata folder into the main
webview. The plugin React app is rendered directly inside the main window.

The worker bundle is loaded by the shared Bun host into one worker per plugin
that declares one. The worker executes plugin logic and native operations.

## Plugin locations

Plugins must always live in the appdata plugins folder:

```text
<appdata>/app.rokii.dev/plugins/<id>
```

Every plugin is a package named `@rokii-plugins/<id>`. The id is unique, as it
is the name of its folder in RokiiApp/extensions, and a plugin whose `name` does
not match its folder is not loaded. The folders are the list of installed plugins.

The plugin build development package:

- Copies the plugin package into appdata.
- Copies `dist` into appdata.
- Watches source changes.
- Updates the appdata copy.
- Never creates a symlink.
- Never loads the plugin from the developer source folder.

The runtime must never follow or resolve a symlink. A plugin path outside
appdata is invalid.

## Plugin API

Plugin developers import `@rokii/api/worker` or `@rokii/api/renderer`, never
`@rokii/api`. The usage guide is `packages/api/README.md`.

Both entries are plain functions over one object, `__rokiiBridge`, typed in
`packages/api/src/shared/bridge.ts`:

- In a worker it is a global set by `plugin-worker.ts`. Each call is a message
  to the webview through the Bun host and Rust.
- In an app it is a constant which Rokii prepends to the bundle before importing
  it. Each loaded app gets its own, bound to its plugin, and calls run directly
  in the webview.

### Capabilities

Everything Rokii does for a plugin (toasts, shell, clipboard...) is a capability
named `<domain>.<name>`, available to workers and apps alike. They are listed in
`packages/api/src/shared/protocol.ts`, which types both sides. A capability can
stream events before its result, as `shell.run` does with output.

To add one: list it in the protocol, add its functions in
`packages/api/src/capabilities/<domain>.ts` and its handler in
`app/src/services/plugin-runtime/api/capabilities/<domain>.ts`. The app does not
compile while a capability has no handler. Nothing in Rust or the Bun host
changes.

| Direction | Plugin code | Fails when |
|---|---|---|
| App to worker | `getWorker<typeof plugin>().name()` | the method does not exist |
| Worker to app | `getApp<typeof methods>().name()` | no open app exposes the method |

Rokii's own results do not use this runtime. Its launcher actions live in
`app/src/extensions/core`, installed apps are listed by
`app/src/services/AppsIndexer.ts`, and the Settings and Extensions pages are in
`app/src/routes`.

## Frontend environment

App bundles are read by Rust and imported from a blob URL into the main webview.
They render into a container element with any UI library, and must not use the
React contexts or Zustand stores of Rokii.

## Worker environment

A Bun worker thread, one per plugin, with Bun and Node APIs. It has no DOM, no
`window` and no access to Tauri. Its `console` output is printed by Rokii,
prefixed with the plugin name.

## Plugin manifest (`package.json`)

The types of the `rokii` field, and the API version, are exported by
`@rokii/api/manifest`.

Plugin discovery reads `<appdata>/app.rokii.dev/plugins/<extensionName>/package.json`
directly — no Bun worker is spawned just to inspect metadata.

```json
{
  "name": "@rokii-plugins/my-plugin",
  "rokii": {
    "minimumApiVersion": "1.0.0",
    "icon": "./assets/icon.png",
    "worker": "./dist/worker.js",
    "apps": [
      {
        "id": "my-app",
        "title": "My App", // optional, if not present, the ID will be used
        "subtitle": "Open my custom app view",
        "keywords": ["my", "app"],
        "path": "./dist/my-app.js",
        "indexed": false // this entry is not indexed by the discovery module, the worker can open it with an item which has `open`
      }
    ],
    "settings": {}
  }
}
```

### App launchers

Each entry in `rokii.apps` automatically registers a searchable item in
the launcher using `id`, `title`, `subtitle`, `keywords`, `autocomplete`, and
`icon`. Renderer-only plugins do not need a `worker.js` file to appear in
search results or launch their UI.
This can be disabled with the indexed: false (defaults to true).

### Manifest validation rules

- Worker and app paths must be `./dist/<name>.js`, with a `src/<name>.*` source.
- Icons are optional paths starting with `./`, to a png, jpg, svg or ico file.
- App `title` defaults to the app ID.
- No file or folder of a plugin can be a symlink.
- The plugin folder name cannot be `Rokii`, `Apps` or `Extensions`.
- `rokii.minimumApiVersion` must have the same major as the API version Rokii is built with, and not be newer than it.
- At least one of `rokii.worker` or `rokii.apps` is required.
- Every app declares the `path` of its bundle.
- If `rokii.apps` is non-empty, all app IDs must be unique and not emtpy.

## Plugin worker contract

The default export of `dist/worker.js` is `definePlugin({ start, search, methods })`.
The default export of each app bundle is `defineApp(render)`.

## Worker lifecycle

Every plugin with a worker gets it when the plugin is loaded (app startup or
installation). It stays alive until the plugin is removed or the app closes, so
it can wait for events and run long tasks.

### Start

1. Rokii creates the worker, which imports the plugin.
2. The worker gets its settings and calls `start()`, which Rokii does not wait for.

### Search

1. On every change of the home term Rokii sends the term to each worker.
2. The worker calls `search(term, results)` and shows the returned items.
3. Results of a term which is not current anymore are dropped.

`onSelect` functions stay in the worker: the webview gets an id, and sends it
back when the item is selected. They are forgotten on the next search.

Rokii decides which items are listed: those matching the term by their title,
their keywords or the name of the plugin. A keyword also matches when followed
by arguments. Items with `alwaysShow` are listed even if they don't match, such
as a calculation. Items with `fallback` take any term as input: they are listed
below the matches, whenever the term is not empty.

`launcher.refresh()` makes Rokii call `search` again, for example after a login.

### Settings

`settings.get()` returns `{ [settingId]: value }`. The worker is restarted when
its settings change.

### Reload and recovery

- A change of the manifest or of the worker bundle restarts the worker.
- App bundles are read each time the app is opened.
- Uninstalling destroys the worker and forgets the settings.
- A worker which crashes, or all of them if the Bun host exits, is recreated.
  After 3 restarts in a minute Rokii gives up on it.

### Time limits

Starting a worker times out after 10 seconds, and stopping it after 30.
Searches, methods and `onSelect` have no time limit. A worker blocked in a
synchronous loop does not affect the others.

### Toasts

A toast is drawn inside the Rokii window, so it is not seen while the window is
hidden.

## Bun binary

The app bundles its own Bun as the `rokii-bun` sidecar. The version and checksum
are pinned in `app/scripts/download-bun.mjs`, which Tauri runs before `dev` and
`build`. The binary is not committed. Run `pnpm bun:download` in `app` before
calling `cargo` directly.

## Webview side

In `app/src/services/plugin-runtime`, with one module per
[channel](ARCHITECTURE.md#three-kinds-of-communication):

- `lifecycle.ts` starts, stops and drives workers.
- `internal.ts` handles the calls between apps and their worker.
- `api/` handles the requests of workers, and holds the capabilities.
- `rendererBridge.ts` creates the bridge of each app.
- `ExternalPluginProxy` manages the worker and loads the apps of one plugin.
- `ExtensionsRepository` loads, reloads, removes and restarts plugins.

## Real pages

Settings and extensions are real hash-routed pages, not plugin apps.

Routes:

```text
#/settings
#/extensions
```

Wouter:

```tsx
<Router hook={useHashLocation}>
```

`Rokii` renders:

```tsx
<Switch>
  <Route path="/settings"><SettingsPage /></Route>
  <Route path="/extensions"><ExtensionsPage /></Route>
  <Route><NavigationRenderer /></Route>
</Switch>
```

The launcher items are ScriptItems:

- Open Settings → `navigate('/settings')`
- Manage extensions → `navigate('/extensions')`

The old Settings/Extensions app entries are removed.

The old app navigation stack remains for plugin app pages and other app
navigation.

Escape behavior:

- Hash route active: navigate to `/`.
- Home location: pop launcher stack if stack length > 1.
- Home and stack length 1: clear/focus search.

## Plugin build package

Each entry is built into a single file:

- The worker targets Bun: Node and Bun modules stay available.
- Apps target the webview. Their stylesheet (`dist/<name>.css`) is added to the
  document while the app is rendered.
- Lazy imports are inlined.

The development build package:

- Uses appdata path.
- Copies plugin package into appdata.
- Copies dist output.
- Watches source changes.
- Updates appdata copy.
- Never creates symlink.
- Never removes appdata copy on exit.

The appdata copy remains available to the running app.

## Acceptance

- App bundles render in the main window, with their stylesheet.
- Core apps can use main stores and contexts.
- `start` does not block the frontend.
- `search` results and `onSelect` work.
- App to worker and worker to app calls work.
- `shell.run` streams output, in workers and apps.
- A crashed worker or host is restarted.
- Plugin updates reload the worker, removal destroys it.
- Settings and Extensions routes work, and Escape returns from them.
- The appdata copy of a plugin is used, and no symlink is followed.
