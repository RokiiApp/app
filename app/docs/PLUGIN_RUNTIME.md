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
| Rust | `src-tauri/src/plugin_runtime.rs` | Starts the Bun host, matches replies to requests |
| Bun host | `src-tauri/resources/plugin-runtime/plugin-host.ts` | Starts and stops workers, passes messages |
| Worker | `src-tauri/resources/plugin-runtime/plugin-worker.ts` | Runs the plugin code |

Rust and the host talk over stdin/stdout, one JSON message per line.

## Messages

The same JSON goes through the whole chain. All types are in
[`messages.ts`](../src-tauri/resources/plugin-runtime/messages.ts).

| From | `type` | Meaning |
|---|---|---|
| Rokii | `start`, `stop` | Create or remove a worker |
| Rokii | `search` | Call the plugin's `search` |
| Rokii | `call` | Call one of its `methods` |
| Rokii | `select` | Call the `onSelect` of an item |
| Worker | `request` | Ask Rokii for something (show results, toast, shell...) |
| Both | `reply` | The answer: `result`, or `error` |
| Rokii | `event` | Partial answer, such as command output |
| Host, Rust | `exit` | A worker, or the whole host, died |

Every `reply` has the `id` of what it answers.

## Example

The user types `ls` (fields shortened):

```text
-> {"type":"search","id":"7","pluginName":"shell","term":"ls"}
<- {"type":"request","id":"a1","pluginName":"shell","method":"results.show","args":[[...]],"term":"ls"}
-> {"type":"reply","id":"a1","pluginName":"shell"}
<- {"type":"reply","id":"7","pluginName":"shell"}
```

`->` goes to the worker, `<-` comes from it.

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
- `search`, `call` and `select` have no time limit.
