/**
 * Every message of the plugin runtime. The same JSON travels the whole chain:
 *   webview  <->  Rust  <->  Bun host  <->  plugin worker
 * See docs/PLUGIN_RUNTIME.md.
 *
 * `id` matches a `reply` (and its `event`s) with the message which asked for it.
 */

type Message = { id: string; pluginName: string }

export type Start = Message & { type: 'start'; modulePath: string; settings: Record<string, unknown> }

/** What Rokii asks of a plugin. Each one gets a `reply`. */
export type Command =
  | Start
  | Message & { type: 'stop' }
  /** Calls `search` */
  | Message & { type: 'search'; term: string }
  /** Calls one of the `methods` */
  | Message & { type: 'call'; method: string; args: unknown[] }
  /** Calls the `onSelect` of an item */
  | Message & { type: 'select'; callbackId: string }

/** What a plugin asks of Rokii. Gets a `reply`, maybe after some `event`s. */
export type Request = Message & {
  type: 'request'
  method: string
  args: unknown[]
  /** Search term, for requests about the results of a search */
  term?: string
}

/** Success unless it has an `error` */
export type Reply = Message & { type: 'reply'; result?: unknown; error?: string }

/** Partial answer to a `request`, such as the output of a command */
export type Event = Message & { type: 'event'; event: unknown }

/** A worker crashed or, without `pluginName`, the whole Bun host did */
export type Exit = { type: 'exit'; pluginName?: string; error?: string }
