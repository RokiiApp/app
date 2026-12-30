# How plugins run

A plugin can have **apps** (screens, drawn inside the Rokii window) and a
**worker** (background logic, run by Bun). Apps run directly in the window. This
page is about workers.

## The chain

```text
Rokii window  <->  Rust  <->  Bun host  <->  one worker per plugin
```

| Part | File | Job |
|---|---|---|
| Window | `src/services/plugin-runtime/` | Sends commands, does what plugins ask |
| Rust | `src-tauri/src/plugin_runtime/` | Starts the Bun host, matches replies to requests |
| Bun host | `src-tauri/resources/plugin-runtime/plugin-host.ts` | Starts and stops workers, passes messages |
| Worker | `src-tauri/resources/plugin-runtime/plugin-worker.ts` | Runs the plugin code |

Rust and the host talk over stdin/stdout, one JSON message per line.

## Messages

The same JSON goes through the whole chain. Every message has a `channel`, one
for each kind of communication, and every `reply` has the `channel` and `id` of
what it answers, with a `result` or an `error`. Diagrams of each are in
[ARCHITECTURE.md](ARCHITECTURE.md#three-kinds-of-communication).

### `lifecycle`: Rokii runs the plugin

Plugin code does not send these.

| From | `type` | Meaning |
|---|---|---|
| Rokii | `start`, `stop` | Create or remove a worker |
| Rokii | `search` | Call the plugin's `search` |
| Rokii | `select` | Call the `onSelect` of an item |
| Host, Rust | `exit` | A worker, or the whole host, died |

### `internal`: a plugin talks to itself

| From | `type` | Meaning |
|---|---|---|
| App | `callWorker` | Call one of the worker's `methods` |
| Worker | `callApp` | Call a function given to `expose()` |

### `api`: a plugin uses Rokii

| From | `type` | Meaning |
|---|---|---|
| Worker | `request` | Ask for something (show results, toast, shell...) |
| Rokii | `event` | Partial answer, such as command output |

Apps use the same API with direct function calls, without messages.

### Where the code of each channel is

| Channel | Types (`resources/plugin-runtime/`) | Worker (`worker/`) | Rust (`plugin_runtime/`) | Window (`plugin-runtime/`) |
|---|---|---|---|---|
| `lifecycle` | `protocol/lifecycle.ts` | `lifecycle.ts` | `lifecycle.rs` | `lifecycle.ts` |
| `internal` | `protocol/internal.ts` | `internal.ts` | `internal.rs` | `internal.ts` |
| `api` | `protocol/api.ts` | `api.ts` | `api.rs` | `api/` |

## Example

The user types `ls` (fields shortened):

```text
-> {"channel":"lifecycle","type":"search","id":"7","pluginName":"shell","term":"ls"}
<- {"channel":"api","type":"request","id":"a1","pluginName":"shell","method":"results.show","args":[[...]],"term":"ls"}
-> {"channel":"api","type":"reply","id":"a1","pluginName":"shell"}
<- {"channel":"lifecycle","type":"reply","id":"7","pluginName":"shell"}
```

`->` goes to the worker, `<-` comes from it.

## Secrets

`secrets.*` requests are answered by Rust (`src-tauri/src/secrets.rs`) and never
reach the window. They are kept in the OS keyring, with one entry per plugin.
Traces leave them out.

A setting with `"secret": true` is written to the keyring by the settings page
(`plugin_secret_setting_set`, and there is no command to read it). The window only
keeps when it was saved, and Rust puts the value in the settings of `start`.

Rust only starts a worker under the name of the folder which holds it. This keeps
plugins apart in the API, but it is not a sandbox: a hostile plugin runs as the
user and can read the keyring.

## Debugging

Run with tracing to print every message between Rust and the host:

```sh
ROKII_PLUGIN_TRACE=1 pnpm app:dev
```

Long messages are cut. Traces include plugin settings, so check them for secrets
before sharing.

| You see | Where it comes from |
|---|---|
| `[Plugin trace]` | A message (tracing only) |
| `[Bun host] [name] ...` | `console` output or an error of plugin `name` |
| `[Plugin output]` | Something written straight to stdout |

Window-side errors are in the DevTools console.

## When things fail

- A worker that does not start in 10 seconds is stopped.
- A crashed worker is restarted, at most 3 times a minute.
- If the Bun host dies, pending requests fail and all workers are recreated.
- `search`, `callWorker` and `select` have no time limit.
