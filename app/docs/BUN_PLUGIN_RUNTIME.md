# Bun Plugin Runtime Implementation

## Purpose

This document defines the implementation required to run external Rokii plugins
in isolated Bun worker threads instead of dynamically importing plugin code
into the trusted main Tauri webview.

The implementation should:

- Prevent external plugin code from directly invoking Tauri plugin commands.
- Keep trusted Rokii services, including `ShellService`, in the main webview.
- Use one shared Bun process for all plugin workers.
- Use one Bun worker thread per active external plugin.
- Communicate through a validated host RPC protocol.
- Migrate every external plugin to the new Bun worker contract.
- Keep core Rokii extensions trusted and in the main webview.
- Keep external plugin React apps isolated from the trusted main webview.
- Terminate inactive workers.
- Avoid one Tauri webview per plugin.

This document is an implementation specification. It does not require
per-worker filesystem/network/process permission enforcement. Bun workers
may use Bun/Node APIs directly. The security boundary being enforced is:

> External plugin code cannot directly access Tauri IPC or directly invoke
> Tauri plugin commands.

The host RPC contract remains the API for Rokii-specific actions.

There is no backward compatibility requirement. Existing plugins must be
migrated before the runtime switch. The launcher must reject or fail to load
plugins that do not satisfy the new contract.

---

## Current state

### External plugin loading

The current external plugin loading path is:

```text
ExtensionModuleImporter.get()
  -> ExternalModuleImporter.import()
  -> dynamic import(asset://.../plugins/<name>/dist/index.js)
  -> module.default
  -> new Extension(module.default)
```

Relevant files:

- `app/src/services/ExtensionModuleImporter.ts`
- `app/src/services/ExternalModuleImporter.ts`
- `app/src/extensions/Extension.ts`
- `app/src/extensions/repo/ExtensionsRespository.ts`
- `app/src/utils/extensions/getExternalExtensions.ts`

The external plugin bundle is dynamically imported into the main webview.
External plugin code therefore shares the main webview JavaScript realm with:

- Rokii trusted code.
- `window.__TAURI_INTERNALS__`.
- Tauri plugin IPC.
- Tauri plugin permissions.
- The trusted `ShellService`.

This is the security problem.

### Current plugin API

The external module contract is `ExtensionModule`:

```ts
interface ExtensionModule {
  minimumApiVersion: string
  icon: string
  name: string
  run: (context: ExtensionContext) => Promise<void>
  settings?: Record<string, Setting>
  initialize?: (settings: Record<string, unknown>) => void
  initializeAsync?: (
    callback: (data: unknown) => void,
    settings: Record<string, unknown>
  ) => Promise<void>
  onMessage?: (data: unknown) => void
  apps?: App[]
}
```

Relevant files:

- `packages/api/src/extensions/ExtensionModule.ts`
- `packages/api/src/extensions/ExtensionContext.ts`
- `packages/api/src/extensions/AppContext.ts`
- `packages/api/src/extensions/Navigation.ts`
- `packages/api/src/apps/App.ts`

The current plugin contract contains functions and React values:

- `run(context)`
- `initialize(settings)`
- `initializeAsync(callback, settings)`
- `onMessage(data)`
- `context.ui.displayItems`
- `context.actions.*`
- `context.navigation.push(element)`
- `ScriptItem.run(event, navigation)`
- `App.render(context, props)` returns a ReactNode.

These values cannot be transferred through `postMessage`.

### Current lifecycle

`useAppLifecycle` currently:

- Runs every external plugin on every term.
- Runs every plugin when a plugin is added.
- Runs every plugin when home is entered.
- Removes all results when term/isHome changes.
- Uses `ExtensionContextProvider` to create a context with real functions.

Relevant file:

- `app/src/main/hooks/useRunPlugins.ts`

This behavior is not compatible with a worker per plugin if every plugin
worker is kept active forever. A separate plugin activation/lifecycle model
is required.

### Current React apps

`ExtensionApp` currently:

```tsx
return extensionApp.render(context, { previousTerm })
```

The returned ReactNode is rendered directly in the trusted main webview.

Relevant files:

- `app/src/main/hooks/useApp.ts`
- `app/src/main/components/ExtensionApp.tsx`
- `packages/api/src/apps/App.ts`

React elements contain functions/symbols and cannot be transferred through
`postMessage`.

### Current shell contract

The shell contract has already been implemented as a window-event API:

- `@rokii/api` exports `shellCommand`.
- `shellCommand` dispatches a request event.
- `ShellService` listens for requests.
- `ShellService` executes through `@tauri-apps/plugin-shell`.
- `ShellService` returns stdout/stderr/close/result through window events.
- `RokiiApp.initializeServices()` starts `ShellService`.
- `shell:allow-execute` is present in the core capability.

Relevant files:

- `packages/api/src/shell/index.ts`
- `packages/api/src/index.ts`
- `app/src/services/ShellService.ts`
- `app/src/RokiiApp.ts`
- `app/src-tauri/capabilities/core.json`

The shell contract is the primary API contract to preserve in the Bun worker.

The current shell contract is only usable in a browser window because it uses:

- `window.addEventListener`
- `window.removeEventListener`
- `window.dispatchEvent`
- `CustomEvent`
- `crypto.randomUUID`

A Bun worker has no `window`.

### Current direct Tauri risk

The core capability grants Tauri plugin permissions to the main webview.

External plugin code loaded into the main webview can directly use:

- `@tauri-apps/api/core` `invoke`
- `@tauri-apps/plugin-shell`
- `@tauri-apps/plugin-fs`
- `@tauri-apps/plugin-http`
- Other Tauri plugins.

The Tauri capability applies to the main webview, not individual JavaScript
modules.

The Bun worker runtime must remove external plugin code from that webview.

---

## Decision

Use:

```text
Trusted main Tauri webview
  |
  | Tauri events / invoke
  v
Trusted Rust process manager
  |
  | JSON-lines stdin/stdout
  v
One shared Bun process
  |
  | postMessage
  +-- Bun worker/plugin A
  +-- Bun worker/plugin B
  +-- Bun worker/plugin C
```

Each active external plugin gets one Bun worker thread.

The shared Bun process is a runtime host. It is not a plugin.

The Rust process manager:

- Starts/stops the Bun process.
- Sends JSON-line commands to Bun.
- Reads JSON-line responses/events.
- Emits Tauri events to the main webview.
- Receives Tauri invoke/event responses from the main webview.
- Terminates workers through Bun host commands.
- Applies watchdogs/timeouts.

The main webview:

- Remains trusted.
- Owns Tauri plugin permissions.
- Owns `ShellService`.
- Owns host API execution.
- Receives plugin host RPC events.
- Executes approved Rokii APIs.
- Sends serialized responses back.
- Renders trusted native UI.

The Bun worker:

- Loads the external plugin bundle.
- Executes plugin logic.
- Has no `window`.
- Has no `window.__TAURI_INTERNALS__`.
- Has no direct Tauri IPC.
- Communicates only through `postMessage` to the Bun host.
- Uses a `window` shim for the existing event API contract.
- Uses proxy functions for the current `ExtensionContext`.

The Bun worker may use Bun/Node APIs directly. This is intentional.

The implementation does not require per-worker filesystem/network/process
permission enforcement.

---

## Bun binary and host script deployment

### Linux/Fedora first, platform abstraction

The first supported environment is Fedora Linux on x86_64.

The implementation must not hard-code Fedora/Linux behavior throughout the
Rust process manager. Add a platform abstraction:

```rust
trait BunPlatformRuntime {
    fn runtime_id(&self) -> &'static str;
    fn bun_binary_name(&self) -> &'static str;
    fn bun_binary_resource_path(&self) -> Result<PathBuf, RuntimeError>;
    fn host_script_resource_path(&self) -> Result<PathBuf, RuntimeError>;
    fn configure_command(&self, command: &mut Command) -> Result<(), RuntimeError>;
    fn prepare_executable(&self, path: &Path) -> Result<(), RuntimeError>;
}
```

Implement:

```text
LinuxFedoraRuntime
```

Future environments should add a new implementation with the same interface.

The process manager should receive `Arc<dyn BunPlatformRuntime>` and never
branch on `cfg!(windows)`/`cfg!(target_os...)` outside platform implementations.

The first Linux/Fedora implementation should:

- Resolve `bun-x86_64-unknown-linux-gnu`.
- Set executable permission on the Bun binary.
- Resolve Tauri resource paths.
- Configure `Command` for Fedora Linux.
- Set a clean environment for the Bun host.
- Use Unix process termination.

The implementation should be generic enough that a future environment can add:

- Binary name/path resolution.
- Executable preparation.
- Process creation flags.
- Process termination.
- Environment setup.
- Resource path resolution.

No other environment implementation is required now.

### Recommended Bun binary packaging

Bundle Bun as a Tauri external binary/sidecar:

```text
app/src-tauri/binaries/
  bun-x86_64-unknown-linux-gnu
```

Tauri external binary naming must follow the Tauri target-triple convention.

The implementation agent must verify the exact Tauri 2 external binary naming
and sidecar API for the installed Tauri version.

If Tauri external binary/sidecar support is unsuitable, the fallback is:

- Bundle Bun in `tauri.conf.json` resources.
- Resolve the resource path through the Tauri path API.
- Launch with Rust `std::process::Command`.
- Set executable permissions on Unix before launch.

The preferred implementation is externalBin/sidecar.

The initial Fedora Linux package should contain only:

```text
bun-x86_64-unknown-linux-gnu
```

Future environments should add their own target-triple binary and platform
runtime implementation.

### Host script packaging

Bundle the Bun host script as a Tauri resource:

```text
app/src-tauri/resources/plugin-runtime/
  plugin-host.ts
  plugin-worker.ts
```

The host script should not be dynamically downloaded.

The Rust process manager should resolve the resource path and launch:

```text
bun run <resource-dir>/plugin-runtime/plugin-host.ts
```

For production builds, the resource path must be resolved through Tauri.

For development builds, the resource path must also work from
`app/src-tauri/resources`.

### Host process launch

The Rust process manager should:

1. Resolve the Bun binary path.
2. Resolve the host script path.
3. Spawn:

   ```text
   bun run <plugin-host.ts>
   ```

4. Capture stdin/stdout/stderr.
5. Keep the process alive.
6. Use JSON-lines on stdin/stdout.
7. Send stderr to trusted application logs.
8. Restart the Bun process on unexpected exit.
9. Never restart silently; log the error explicitly.

The process manager should start the Bun process lazily on first plugin use,
or at app startup if startup latency is acceptable.

The preferred implementation is lazy startup.

---

## Bun host process

The Bun host process is `plugin-host.ts`.

It has two responsibilities:

1. Receive JSON-line commands from Rust.
2. Manage one Bun worker per plugin.

### Host command protocol

The Rust <-> Bun host protocol is JSON-lines.

Each message must contain:

```ts
type HostMessage = {
  id: string
  type: string
  payload?: unknown
}
```

The host should support:

```ts
type HostCommand =
  | { type: 'plugin.create'; pluginName: string; modulePath: string }
  | { type: 'plugin.destroy'; pluginName: string }
  | { type: 'plugin.run'; pluginName: string; term: string; context: SerializedContext }
  | { type: 'plugin.init'; pluginName: string; settings: Record<string, unknown> }
  | { type: 'plugin.initializeAsync'; pluginName: string; settings: Record<string, unknown> }
  | { type: 'plugin.onMessage'; pluginName: string; data: unknown }
  | { type: 'plugin.app.render'; pluginName: string; appId: string; context: SerializedAppContext; props: { previousTerm: string } }
  | { type: 'plugin.hostResponse'; requestId: string; result?: unknown; error?: string }
```

The exact command names are implementation details. The contract must remain
typed and versioned.

Every command should:

- Include a unique request ID for request/response.
- Include a plugin name.
- Include a protocol version.
- Validate the payload before use.
- Return structured errors.

The host should never trust plugin-provided messages.

### Host worker map

The Bun host should keep:

```ts
Map<string, {
  worker: Worker
  state: 'creating' | 'ready' | 'running' | 'error'
  modulePath: string
}>
```

One worker per plugin name.

The host must:

- Reject duplicate plugin create.
- Destroy an existing worker before recreating.
- Destroy workers on plugin removal.
- Destroy workers on app shutdown.
- Destroy workers on plugin error.
- Track pending host RPC requests.
- Track pending plugin requests.
- Apply a timeout for worker startup.
- Apply a timeout for plugin run.
- Apply a timeout for plugin initialization.

### Worker creation

The host creates:

```ts
const worker = new Worker(
  new URL('./plugin-worker.ts', import.meta.url).href,
  {
    smol: true
  }
)
```

The worker script receives:

```ts
{
  pluginName,
  modulePath
}
```

The host should create workers lazily.

The host should not create a worker for every installed plugin at startup.

### Worker startup

The worker:

1. Installs the `window` shim.
2. Installs the `CustomEvent` shim.
3. Installs the host RPC proxy.
4. Dynamically imports the plugin bundle.
5. Validates `module.default`.
6. Sends worker metadata to the Bun host.

Worker metadata:

```ts
type PluginWorkerMetadata = {
  pluginName: string
  hasRun: boolean
  hasInitialize: boolean
  hasInitializeAsync: boolean
  hasOnMessage: boolean
  appIds: string[]
  minimumApiVersion: string
  icon: string
  settings: Record<string, unknown>
}
```

The worker cannot send functions through `postMessage`.

The host receives capability booleans, not functions.

The host should validate:

- `minimumApiVersion`.
- `name`.
- `icon`.
- `run` is a function.
- `apps` is an array.
- App IDs are unique.
- Settings schema shape.

The worker should perform module validation and send structured errors.

The host should never assume plugin metadata is valid.

---

## Plugin worker script

The worker script is `plugin-worker.ts`.

It runs in a Bun worker thread.

It must not have:

- `window`.
- `window.__TAURI_INTERNALS__`.
- Direct Tauri IPC.
- A trusted main webview reference.

It should install:

1. `window` event shim.
2. `CustomEvent` shim.
3. `Event` shim.
4. `crypto.randomUUID` if Bun does not provide it.
5. Host RPC proxy.

### Window shim

The existing `@rokii/api` shell contract expects:

```ts
window.addEventListener(type, listener)
window.removeEventListener(type, listener)
window.dispatchEvent(event)
```

The worker must provide a shim:

```ts
const windowShim = {
  addEventListener(type, listener) {},
  removeEventListener(type, listener) {},
  dispatchEvent(event) {}
}
```

The shim is an isolated event bus.

It must not expose:

- DOM.
- Main webview window.
- Tauri IPC.
- `window.open`.
- `window.parent`.
- `window.top`.
- `window.frames`.
- `window.location`.

For shell requests:

```text
shellCommand()
  -> windowShim.dispatchEvent(CustomEvent(SHELL_COMMAND_REQUEST_EVENT))
  -> windowShim sends host RPC request
  -> Bun host
  -> Rust
  -> main webview bridge
  -> ShellService
  -> response
  -> Rust
  -> Bun host
  -> worker shim
  -> windowShim dispatch response event
  -> shellCommand promise resolves
```

The shim should only dispatch known Rokii event names.

The initial implementation only needs the shell event contract.

General host API events can use the same event bus later.

### CustomEvent shim

The worker must provide a `CustomEvent` class with:

- `type`
- `detail`
- `bubbles`
- `cancelable`
- `composed`

The worker's existing `CustomEvent` may be available. Use a shim only if
necessary.

### Host RPC proxy

The worker should expose an RPC function:

```ts
rpc.request(type, payload): Promise<unknown>
```

The worker sends:

```ts
{
  id,
  type,
  payload
}
```

to the Bun host using `postMessage`.

The Bun host forwards host RPC requests to Rust.

The Rust process manager emits a Tauri event to the main webview.

The main webview bridge validates the request and executes the approved API.

The response returns:

```text
main webview
  -> Rust
  -> Bun host
  -> worker
  -> rpc promise
```

The worker must apply:

- Request ID correlation.
- Timeout.
- Error serialization.
- Pending request cleanup.

### Plugin module import

The worker receives `modulePath`.

It should dynamically import:

```ts
const module = await import(modulePath)
const plugin = module.default
```

The exact import mechanism must be tested in Bun:

- File URL.
- Absolute path.
- `file://` URL.
- Cache-busting query.

Current plugin bundle is `dist/index.js`.

The implementation agent should test dynamic import in a Bun worker before
committing to the path format.

If Bun worker dynamic import cannot load the current Vite ESM bundle, use:

- A Bun host `import()` from the host process.
- A worker `import()` from a file URL.
- A generated worker entry that imports the module path.

Do not fall back to dynamic import in the main webview.

---

## External plugin proxy

The main webview must no longer hold external plugin functions.

The `Extension` class should be split:

1. Trusted core `Extension` implementation.
2. External plugin proxy.

The external plugin proxy should contain:

```ts
type ExternalPluginProxy = {
  name: string
  icon: string
  minimumApiVersion: string
  settings: Record<string, Setting>
  appIds: string[]
  workerHandle: PluginWorkerHandle
}
```

The proxy must not contain:

- `run` function.
- `initialize` function.
- `initializeAsync` function.
- `onMessage` function.
- `App.render` function.

The proxy exposes host methods:

```ts
proxy.run(context): Promise<void>
proxy.init(settings): Promise<StoredExtensionSettings>
proxy.initializeAsync(settings): Promise<void>
proxy.onMessage(data): Promise<void>
proxy.getApp(appId): ExternalAppProxy
```

These methods send commands to the Bun host.

The proxy should not directly execute plugin code.

### ExtensionModuleImporter

`ExtensionModuleImporter.get()` should:

1. Resolve plugin path.
2. Create a plugin worker through `PluginRuntime`.
3. Receive worker metadata.
4. Validate API version.
5. Validate required activation metadata.
6. Validate required new API contract.
7. Create `ExternalPluginProxy`.
8. Return the proxy.

`ExternalModuleImporter.import()` must not be used for external plugins.

The dynamic import in the main webview must be deleted.

### Repository

`ExtensionsRepository` should store:

- Trusted core `Extension`.
- External `ExternalPluginProxy`.

The repository event should carry a common interface.

The current `ExtensionLoadedEvent` type should be updated.

The repository must:

- Destroy the plugin worker when plugin removed.
- Destroy the worker on app shutdown.
- Recreate the worker on plugin reload.
- Avoid stale worker handles.

---

## Serialized context

The worker cannot receive real functions.

The main webview must create a serialized context input.

The context should contain only structured data:

```ts
type SerializedExtensionContext = {
  term: string
  settings: Record<string, unknown>
  navigation: {
    stackDepth: number
  }
}
```

The worker creates proxy functions:

```ts
const context = {
  term,
  settings,
  navigation: {
    push: (element) => rpc.request('navigation.push', serializeElement(element)),
    pop: () => rpc.request('navigation.pop')
  },
  ui: {
    displayItems: items => rpc.request('ui.displayItems', items),
    hideItem: id => rpc.request('ui.hideItem', id),
    updateItem: (id, item) => rpc.request('ui.updateItem', { id, item })
  },
  actions: {
    showToast: toast => rpc.request('actions.showToast', toast),
    reveal: path => rpc.request('actions.reveal', path),
    open: url => rpc.request('actions.open', url),
    copyToClipboard: text => rpc.request('actions.copyToClipboard', text),
    hideWindow: () => rpc.request('actions.hideWindow'),
    replaceTerm: term => rpc.request('actions.replaceTerm', term),
    setSearchTerm: term => rpc.request('actions.setSearchTerm', term),
    focusSearchBar: () => rpc.request('actions.focusSearchBar'),
    clearSearchBar: () => rpc.request('actions.clearSearchBar')
  }
}
```

The worker proxy functions send host RPC.

The main webview bridge executes:

- `ui.displayItems`
- `ui.hideItem`
- `ui.updateItem`
- `actions.showToast`
- `actions.reveal`
- `actions.open`
- `actions.copyToClipboard`
- `actions.hideWindow`
- `actions.replaceTerm`
- `actions.setSearchTerm`
- `actions.focusSearchBar`
- `actions.clearSearchBar`

The main webview bridge must validate request names.

The host must not execute arbitrary JavaScript.

### Item serialization

`Item` objects contain:

- Primitive fields.
- `ScriptItem.run` function.
- `AppItem.appName`.

The worker cannot send `ScriptItem.run` through `postMessage`.

The host RPC should serialize items to a data shape:

```ts
type SerializedItem = {
  id: string
  title: string
  subtitle: string
  keyword: string[]
  autocomplete: string
  icon?: string
  group?: string
  order?: number
  type: 'info' | 'script' | 'app'
  appName?: string
  scriptActionId?: string
}
```

For script items:

- The worker registers the script function by callback ID.
- The host stores callback ID -> worker request.
- When the result is selected, the host sends `script.run` to the worker.
- The worker invokes the original `ScriptItem.run`.
- The worker sends the result/error back.

The current `ScriptItem.run(event, navigation)` receives:

- A DOM/SyntheticEvent.
- A real navigation object.

These cannot be transferred.

The initial implementation should:

- Send only a serializable action descriptor.
- Send a normalized event descriptor.
- Send a navigation proxy.
- Invoke the original script function in the worker.
- Return the result/error.

The exact event normalization must be designed carefully.

The host should not transfer DOM event objects.

### Navigation serialization

Navigation:

```ts
type Navigation = {
  push: (element: ReactNode) => void
  pop: () => void
}
```

`ReactNode` cannot be transferred.

The new API removes `navigation.push(element)`.

The migrated plugin API must use:

```ts
navigation.pushApp(appId, props)
```

or an equivalent route object:

```ts
navigation.push({
  appId,
  props
})
```

The implementation should choose one shape and use it consistently.

The recommended shape is:

```ts
navigation.pushApp(appId, props)
```

For React app navigation, use app IDs/routes, not React elements.

All plugins must migrate to the selected shape before runtime switch.

The launcher must reject plugins that still declare `navigation.push(element)`.

---

## Host RPC bridge

The trusted main webview needs a bridge:

```text
PluginHostBridge
  - listens to Tauri event rokii:plugin-host
  - validates pluginName/requestId/type/payload
  - executes approved host API
  - sends response through Tauri invoke/event
```

The bridge should not execute arbitrary plugin-provided code.

The bridge should use existing trusted services:

- `ExtensionContextProvider`
- `ZustandResultsStore`
- `WindowManager`
- `writeText`
- `open`
- `send(CHANNELS...)`
- `ShellService`

The bridge should preserve current behavior.

### Shell bridge

The shell contract is already window-event based.

The worker shim should send:

```ts
{
  type: 'rokii.event',
  eventName: SHELL_COMMAND_REQUEST_EVENT,
  detail: ShellCommandRequest
}
```

The Bun host -> Rust -> main webview bridge receives it.

The main webview bridge dispatches:

```ts
window.dispatchEvent(
  new CustomEvent(SHELL_COMMAND_REQUEST_EVENT, {
    detail
  })
)
```

`ShellService` handles the request.

The main webview bridge listens to:

- `SHELL_COMMAND_RESPONSE_EVENT`
- `SHELL_COMMAND_STDOUT_EVENT`
- `SHELL_COMMAND_STDERR_EVENT`
- `SHELL_COMMAND_CLOSE_EVENT`

It sends them back:

```text
main webview
  -> Rust
  -> Bun host
  -> worker windowShim
```

The worker's `shellCommand()` promise resolves.

The bridge must correlate request IDs.

The bridge must remove listeners after response.

### General host API bridge

The general host API bridge should:

```ts
switch (request.type) {
  case 'ui.displayItems':
    executeUiDisplayItems(request.payload)
    break
  case 'actions.showToast':
    executeShowToast(request.payload)
    break
  ...
  default:
    return structured error
}
```

The bridge must validate:

- Plugin name.
- Request ID.
- Request type.
- Payload shape.
- Plugin worker identity.

The bridge must not accept a request for a plugin that is not active.

The bridge must not accept a request from a stale worker.

The Rust process manager should include a plugin runtime token in every
request so stale workers cannot impersonate active plugins.

The exact token design is implementation detail.

---

## Rust process manager

Create a Rust module:

```text
app/src-tauri/src/plugin_runtime.rs
```

It should:

- Own the Bun process.
- Own stdin/stdout/stderr.
- Own pending requests.
- Own plugin worker state.
- Emit Tauri events.
- Receive Tauri invoke responses.
- Restart Bun on unexpected exit.
- Apply watchdogs.

### Tauri commands

Add Tauri commands:

```rust
#[tauri::command]
async fn plugin_runtime_create(...)

#[tauri::command]
async fn plugin_runtime_destroy(...)

#[tauri::command]
async fn plugin_runtime_run(...)

#[tauri::command]
async fn plugin_runtime_host_response(...)
```

The exact command list may differ.

The main webview bridge can use Tauri invoke.

The Rust process manager should emit:

```text
rokii:plugin-runtime
```

events to the main webview.

The event payload should contain:

- protocol version.
- plugin name.
- request ID.
- request type.
- payload.
- error.

### JSON-lines

The Bun host stdin/stdout protocol should be JSON-lines.

Rust should:

- Read stdout line-by-line.
- Parse JSON.
- Validate protocol version.
- Dispatch events.
- Write commands to stdin.
- Add newline.
- Flush.
- Log malformed JSON explicitly.
- Never silently ignore malformed input.

### Process restart

If the Bun process exits unexpectedly:

1. Log error.
2. Mark all plugin workers destroyed.
3. Emit `plugin-runtime.failed`.
4. Reject pending requests.
5. Do not silently recreate workers.

The implementation agent should decide whether to automatically restart.

Automatic restart is acceptable only if:

- The plugin workers are recreated.
- Plugin state is reinitialized.
- Pending requests are rejected.
- The user sees a clear error.

The initial implementation should reject pending requests and require explicit
restart.

---

## Plugin lifecycle

The current lifecycle runs every plugin on every term.

The Bun runtime should not keep every plugin worker active forever.

### Required lifecycle model

Add plugin activation metadata:

```ts
type PluginActivation = {
  everyTerm?: boolean
  commands?: string[]
  apps?: string[]
  background?: boolean
}
```

Activation metadata is required for every external plugin.

The exact manifest shape is implementation detail.

The plugin contract must reject a plugin without activation metadata.

### Worker creation

Create a worker when:

- A plugin is activated by a command.
- A plugin is first needed for a term.
- A background plugin is explicitly enabled.

Destroy a worker when:

- The plugin command unloads.
- The plugin app closes.
- The plugin is removed.
- The plugin is disabled.
- The app shuts down.
- The worker crashes.
- The plugin exceeds watchdog limits.

### Plugin activation

Every plugin must declare:

```ts
activation: {
  everyTerm?: boolean
  commands?: string[]
  apps?: string[]
  background?: boolean
}
```

The exact shape should be added to `@rokii/api`.

At least one activation field is required.

The launcher must reject:

- Missing activation metadata.
- Empty activation metadata.
- Unknown activation type.
- Unknown command/app ID.

The launcher should:

- Create worker only for activated plugin.
- Destroy worker after command unload.
- Keep background workers only if explicitly declared.

### Initialize lifecycle

Current `Extension.init()`:

- Calls `initialize(settings)`.
- Calls `initializeAsync(callback, settings)`.
- `initializeAsync` callback invokes `onMessage`.

The worker implementation should:

- Send `plugin.init` to worker.
- Worker calls `initialize(settings)`.
- Send `plugin.initializeAsync` to worker.
- Worker calls `initializeAsync(callback, settings)`.
- Worker callback sends `plugin.onMessage` to worker.
- Worker calls `onMessage(data)`.

The main webview should not call plugin functions.

The host should handle:

- `initialize` errors.
- `initializeAsync` rejection.
- `onMessage` errors.
- Background task lifetime.

### Run lifecycle

Current `run(context)` is called for every term.

The worker implementation should:

- Send `plugin.run` with serialized context.
- Worker calls `run(proxyContext)`.
- Worker sends completion/error.
- Host updates result store through RPC.

The host should:

- Apply run timeout.
- Reject stale term requests.
- Ignore stale results.
- Terminate worker on repeated failure.

The current plugin run contract is `Promise<void>`.

The worker should send completion after promise resolves.

---

## React app isolation

External plugin React apps cannot run in the worker because workers have no DOM.

The recommended architecture is:

```text
External plugin logic worker
  |
  | host RPC
  v
Trusted main webview
  |
  | postMessage
  v
Opaque-origin plugin app iframe
  |
  | React DOM rendering
  v
Plugin app UI
```

### Opaque-origin iframe

The plugin app iframe should use:

```html
<iframe
  sandbox="allow-scripts"
  src="..."
/>
```

Do not add `allow-same-origin`.

The iframe:

- Has opaque origin.
- Cannot access the main webview DOM.
- Cannot access `window.parent`.
- Cannot access Tauri IPC.
- Cannot access `window.__TAURI_INTERNALS__`.
- Communicates only through `postMessage`.

The iframe should:

- Load the plugin app bundle.
- Render React.
- Receive serialized app context.
- Send host RPC requests.
- Send UI events.

The iframe should not be the plugin logic worker.

### App bundle loading

The plugin app iframe should load the external plugin bundle.

The plugin bundle already contains:

- `ExtensionModule.default`.
- `apps`.
- `App.render`.

The iframe should:

1. Import plugin module.
2. Find app by ID.
3. Create proxy context.
4. Call `app.render(proxyContext, props)`.
5. Render ReactNode.

The iframe cannot receive real functions or React elements through `postMessage`.

The iframe and worker both load the plugin bundle.

This is acceptable.

The plugin app iframe should not execute the plugin `run()` function.

### App context proxy

The app iframe receives serialized:

```ts
{
  term,
  settings,
  previousTerm
}
```

It creates proxy:

- `actions.*`
- `navigation.*`
- `settings`

The app iframe sends host RPC through `postMessage`.

The trusted main webview bridge executes the API.

### App navigation

Current `navigation.push(element)` cannot work across iframe `postMessage`.

The app API must migrate to route/app IDs.

Recommended:

```ts
navigation.pushApp(appId, props)
```

or:

```ts
navigation.push({
  appId,
  props
})
```

The host:

- Creates a route iframe for app ID.
- Sends serialized props.
- Renders the route in the trusted navigation stack.

The plugin app iframe does not transfer React elements.

The implementation should:

- Reject `navigation.push(element)` during plugin validation.
- Require `navigation.pushApp(appId, props)`.
- Require every plugin app to migrate before runtime switch.

### App migration

Every external plugin app must migrate to:

- Opaque-origin iframe rendering.
- Serialized app context.
- Host API proxy.
- App ID navigation.

The plugin API must not support `navigation.push(element)`.

All plugin apps must migrate before runtime switch.

---

## Plugin worker direct Tauri prevention

The Bun worker must not have:

- `window`.
- `window.__TAURI_INTERNALS__`.
- Tauri IPC.
- A trusted main webview reference.

The worker's `window` shim is a local event bus only.

The worker's `windowShim.dispatchEvent` should:

- Accept only known Rokii event names.
- Send event detail to Bun host.
- Never expose a real browser window.

A plugin can try:

```ts
window.__TAURI_INTERNALS__.invoke(...)
```

The worker shim should not contain `__TAURI_INTERNALS__`.

The worker should fail with `undefined`.

The worker can still use Bun/Node APIs directly.

The implementation agent should test:

```ts
if (window.__TAURI_INTERNALS__) {
  throw new Error('Tauri IPC leaked')
}
```

The test must fail if Tauri IPC is available.

---

## Host API contract

The host RPC contract should be typed in `@rokii/api`.

Add:

```ts
type RokiiHostRequest =
  | { type: 'ui.displayItems'; payload: SerializedItem[] }
  | { type: 'ui.hideItem'; payload: { id: string } }
  | { type: 'ui.updateItem'; payload: { id: string; item: SerializedItem } }
  | { type: 'actions.showToast'; payload: ToastInput }
  | { type: 'actions.reveal'; payload: { path: string } }
  | { type: 'actions.open'; payload: { url: string } }
  | { type: 'actions.copyToClipboard'; payload: { text: string } }
  | { type: 'actions.hideWindow'; payload: undefined }
  | { type: 'actions.replaceTerm'; payload: { term: string } }
  | { type: 'actions.setSearchTerm'; payload: { term: string } }
  | { type: 'actions.focusSearchBar'; payload: undefined }
  | { type: 'actions.clearSearchBar'; payload: undefined }
  | { type: 'shell.request'; payload: ShellCommandRequest }
```

The exact contract should be generated from shared types.

The host bridge should validate:

- Request type.
- Payload.
- Plugin identity.
- Request ID.
- Worker runtime token.
- Protocol version.

The host bridge should reject unknown request types.

The host bridge should not use broad `any`/`unknown` casts.

The implementation agent should add runtime validators.

Zod is not currently a dependency. The implementation agent should use
repository-standard validation or add Zod only if the task requires it.

---

## Build and package changes

### Tauri configuration

Update:

- `app/src-tauri/tauri.conf.json`
- `app/src-tauri/capabilities/core.json`
- `app/src-tauri/Cargo.toml`
- `app/src-tauri/src/main.rs`

The Tauri capability should continue to grant shell execute to the trusted
main webview because `ShellService` uses it.

The external plugin worker cannot access Tauri IPC.

The main webview capability remains global to the main webview.

### External binary

Add Bun external binary:

```text
app/src-tauri/binaries/bun-<target-triple>
```

Update `tauri.conf.json`:

```json
{
  "bundle": {
    "externalBin": [
      "binaries/bun"
    ]
  }
}
```

The exact Tauri 2 syntax must be verified.

### Host resources

Add:

```text
app/src-tauri/resources/plugin-runtime/plugin-host.ts
app/src-tauri/resources/plugin-runtime/plugin-worker.ts
```

Update `tauri.conf.json` resources.

### Rust

Add:

```text
app/src-tauri/src/plugin_runtime.rs
```

Register:

- Process manager.
- Tauri commands.
- Event emitter.

### TypeScript

Add:

```text
app/src/services/plugin-runtime/
  PluginRuntime.ts
  PluginHostBridge.ts
  PluginWorkerProxy.ts
  PluginAppIframe.ts
  PluginRpc.ts
  types.ts
```

The implementation agent should follow existing naming/style.

### API package

Update:

- `packages/api/src/extensions/ExtensionModule.ts`
- `packages/api/src/extensions/ExtensionContext.ts`
- `packages/api/src/extensions/AppContext.ts`
- `packages/api/src/extensions/Navigation.ts`
- `packages/api/src/shell/index.ts`
- `packages/api/src/index.ts`

Add shared host RPC types.

Do not update release/version files.

Release Please owns versions.

---

## Migration plan

Implement in phases.

### Phase 0: Plugin contract migration

Before runtime switch:

1. Add required `activation` metadata to every external plugin.
2. Add required app/command activation IDs.
3. Replace `navigation.push(element)` with `navigation.pushApp(appId, props)`.
4. Replace direct Tauri plugin imports with `@rokii/api` host APIs.
5. Replace direct shell plugin imports with `shellCommand`.
6. Update app iframe context usage.
7. Update plugin build output for Bun worker import.
8. Validate every external plugin against the new contract.
9. Reject every plugin that does not satisfy the new contract.

Acceptance:

- Every external plugin has activation metadata.
- Every external plugin uses app ID navigation.
- Every external plugin uses the new host API contract.
- Every external plugin bundle loads in a Bun worker.
- No external plugin uses the old contract.
- Runtime switch does not load an old plugin.

### Phase 1: Bun host and worker proof

1. Bundle Bun binary.
2. Launch Bun host process.
3. Send JSON-line ping/pong.
4. Create one Bun worker.
5. Worker sends ready.
6. Worker loads a test plugin bundle.
7. Worker sends metadata.
8. Worker receives run command.
9. Worker calls `run(proxyContext)`.
10. Worker sends completion.

Acceptance:

- Bun process starts.
- Worker starts.
- Plugin bundle loads.
- Worker metadata arrives.
- Run completes.
- Worker terminates.

### Phase 2: Host RPC and shell

1. Add worker `window` shim.
2. Add shell request event.
3. Add Rust event forwarding.
4. Add main webview bridge.
5. Dispatch shell request to `ShellService`.
6. Return shell response.
7. Resolve `shellCommand`.

Acceptance:

- `shellCommand('echo hello')` works from worker.
- stdout/stderr/close listeners work.
- Error response rejects.
- Request IDs correlate.
- No direct Tauri IPC in worker.

### Phase 3: External plugin proxy

1. Replace external dynamic import.
2. Create `ExternalPluginProxy`.
3. Worker metadata creates proxy.
4. `proxy.run` sends worker run.
5. `proxy.init` sends worker init.
6. `proxy.initializeAsync` sends worker initialize.
7. `proxy.onMessage` sends worker message.
8. `ui.*` and `actions.*` execute through host bridge.

Acceptance:

- External plugin results display.
- Settings initialize.
- initializeAsync/onMessage work.
- Plugin action works.
- External plugin code no longer imported in main webview.

### Phase 4: Lifecycle

1. Add activation metadata.
2. Add lazy worker creation.
3. Add worker destroy.
4. Add plugin removal destroy.
5. Add app shutdown destroy.
6. Add watchdog.
7. Add stale request rejection.

Acceptance:

- Inactive plugin worker absent.
- Removed plugin worker destroyed.
- App shutdown destroys workers.
- Worker crash is handled.
- Infinite loop is terminated by watchdog.

### Phase 5: React apps

1. Add opaque-origin plugin app iframe.
2. Load plugin app bundle in iframe.
3. Create app context proxy.
4. Send app host RPC.
5. Add app ID navigation.
6. Reject unsupported element navigation.

Acceptance:

- External app renders in iframe.
- App actions execute through host.
- App cannot access main DOM.
- App cannot access Tauri IPC.
- App ID navigation works.
- Unsupported element navigation is rejected.

### Phase 6: Plugin migration and cleanup

1. Remove external dynamic import.
2. Remove `ExternalModuleImporter` for plugins.
3. Remove main-webview external plugin code.
4. Migrate every plugin to required activation metadata.
5. Migrate every plugin app to app ID navigation.
6. Remove unsupported old plugin contract.
7. Add plugin runtime diagnostics.
8. Add tests.

---

## Testing

### Unit tests

Add tests for:

- JSON-line protocol parse.
- Protocol version validation.
- Request ID correlation.
- Worker metadata validation.
- Host RPC type validation.
- Shell event correlation.
- Window shim event bus.
- `CustomEvent` shim.
- Worker timeout.
- Worker destroy.
- Stale worker request rejection.
- Invalid plugin module.
- Invalid app ID.
- Invalid settings.

### Integration tests

Test:

1. Bun process starts.
2. Bun process stops.
3. Bun process restart.
4. Worker create.
5. Worker load.
6. Worker run.
7. Worker init.
8. Worker initializeAsync.
9. Worker onMessage.
10. Worker destroy.
11. Multiple plugin workers coexist.
12. Plugin A cannot access plugin B state.
13. Plugin worker cannot access Tauri IPC.
14. Plugin worker shellCommand works.
15. Plugin worker host API works.
16. Plugin worker direct Bun/Node API works if intentionally tested.
17. Plugin worker infinite loop is terminated.
18. Plugin worker crash is handled.
19. Plugin worker memory growth is handled by watchdog.
20. Plugin removal destroys worker.
21. App shutdown destroys workers.
22. Plugin reload recreates worker.

### Shell tests

Test:

- `echo hello`.
- stdout streaming.
- stderr streaming.
- close payload.
- exit code.
- signal.
- command error.
- request ID correlation.
- two concurrent shell commands.
- listener cleanup.
- response cleanup.

### React app tests

Test:

- App iframe loads.
- App iframe opaque origin.
- App iframe cannot access main DOM.
- App iframe cannot access Tauri IPC.
- App context proxy.
- App action RPC.
- App ID navigation.
- Unsupported element navigation rejection.

### Platform tests

Test on:

- Fedora Linux x86_64.

Test:

- Bun external binary path.
- Bun executable permission.
- Resource path.
- Plugin path.
- File URL.
- Worker dynamic import.
- JSON-lines.
- Process termination.

---

## Acceptance criteria

The implementation is complete when:

1. External plugin code is not dynamically imported into the main webview.
2. External plugin logic runs in a Bun worker.
3. One worker exists per active external plugin.
4. The shared Bun process is managed by Rust.
5. The worker has no Tauri IPC.
6. The worker's `window` shim is local only.
7. `window.__TAURI_INTERNALS__` is undefined in worker.
8. Direct Tauri invoke from worker fails.
9. `shellCommand` works through worker event shim -> host -> ShellService.
10. `ShellService` remains trusted in main webview.
11. `ui.*` and `actions.*` execute through host RPC.
12. External plugin results display.
13. External plugin settings initialize.
14. initializeAsync/onMessage work.
15. External plugin React app runs in opaque-origin iframe.
16. App iframe cannot access Tauri IPC.
17. App iframe cannot access main DOM.
18. App ID navigation works.
19. Unsupported element navigation is rejected.
20. Worker termination works.
21. Worker crash is handled.
22. Infinite loop watchdog works.
23. Plugin removal destroys worker.
24. App shutdown destroys workers.
25. Core extensions remain trusted and unchanged.
26. Migrated plugin shell contract works.
27. Release/version files remain untouched.

---

## Explicit non-goals

The initial implementation does not require:

- Per-worker Deno-style permissions.
- Per-worker filesystem/network/process restrictions.
- One OS process per plugin.
- One Tauri webview per plugin.
- Full React element transfer.
- `navigation.push(<ReactNode>)` support.
- Direct Node runtime in browser WebWorker.
- Strict Bun loader sandbox.
- A shared worker for all plugins.
- One worker per plugin forever.

The initial implementation should not claim:

- Bun workers provide an OS security boundary.
- Bun workers provide per-plugin filesystem/network/process permissions.
- Bun workers provide a hard per-worker memory limit.
- Bun worker termination is production-stable.
- A shared worker is isolated between plugins.

---

## Security boundary statement

The Bun worker runtime prevents:

- Direct Tauri IPC access.
- Direct Tauri plugin invoke from external plugin code.
- External plugin code sharing the trusted main webview realm.
- External plugin code accessing the trusted main DOM.
- External plugin code accessing `window.__TAURI_INTERNALS__`.

The Bun worker runtime does not prevent:

- Direct Bun/Node filesystem access.
- Direct Bun/Node networking.
- Direct child process spawning.
- Direct Bun native APIs.
- Plugin A from affecting plugin B through shared Bun process resources.
- Plugin worker CPU/memory denial-of-service without watchdog.

The host RPC contract remains the API for Rokii-specific actions.

The implementation agent should document this boundary clearly.

---

## Implementation agent checklist

Before coding:

- [ ] Verify Tauri 2 external binary/sidecar API.
- [ ] Verify Bun binary target-triple naming.
- [ ] Verify Bun worker dynamic import of plugin ESM.
- [ ] Verify Bun worker `smol` option.
- [ ] Verify Bun worker terminate behavior.
- [ ] Verify Bun worker `postMessage` structured clone.
- [ ] Verify Bun worker `crypto.randomUUID`.
- [ ] Verify Bun worker `CustomEvent` availability.
- [ ] Verify Tauri event/from Rust to main webview.
- [ ] Verify Tauri invoke response path.
- [ ] Verify Tauri resource path resolution.
- [ ] Verify plugin path file URL.
- [ ] Verify opaque-origin iframe behavior.
- [ ] Verify iframe cannot access Tauri IPC.
- [ ] Verify current plugin bundle React dependencies.

Before completion:

- [ ] External dynamic import removed.
- [ ] Worker no Tauri IPC.
- [ ] Shell contract works.
- [ ] Host RPC validates.
- [ ] Worker lifecycle works.
- [ ] React app iframe works.
- [ ] Core extensions unchanged.
- [ ] Tests pass.
- [ ] Fedora Linux x86_64 tested.
- [ ] Release/version files untouched.
