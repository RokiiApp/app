/**
 * Every message of the plugin runtime. The same JSON travels the whole chain:
 *   webview  <->  Rust  <->  Bun host  <->  plugin worker
 * See docs/PLUGIN_RUNTIME.md.
 */
import type { ApiEvent, ApiRequest } from './api'
import type { Reply } from './base'
import type { CallApp, CallWorker } from './internal'
import type { Exit, LifecycleCommand, Start, Stop } from './lifecycle'

export type * from './api'
export type * from './base'
export type * from './internal'
export type * from './lifecycle'

/** What Rokii sends to a plugin. Each one gets a `reply` */
export type Command = LifecycleCommand | CallWorker

/** The commands which reach the worker. The host runs the other ones */
export type WorkerCommand = Exclude<Command, Start | Stop>

/** What a plugin asks of Rokii. Each one gets a `reply` */
export type PluginRequest = ApiRequest | CallApp

/** How Rokii answers a `PluginRequest` */
export type Answer = Reply<'api' | 'internal'> | ApiEvent

export type ToHost = Command | Answer
export type FromHost = PluginRequest | Reply | Exit
