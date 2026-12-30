/**
 * The three channels of the plugin runtime. Every message belongs to one:
 * - `lifecycle`: Rokii runs the plugin
 * - `internal`: the apps and the worker of one plugin talk to each other
 * - `api`: a plugin uses what Rokii offers
 */
export type Channel = 'lifecycle' | 'internal' | 'api'

/** `id` matches a `reply` (and its `event`s) with the message which asked for it */
export type Message<C extends Channel> = { channel: C; id: string; pluginName: string }

/** Answers a message, on its channel. Success unless it has an `error` */
export type Reply<C extends Channel = Channel> = Message<C> & { type: 'reply'; result?: unknown; error?: string }
