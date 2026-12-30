/** Lifecycle channel: Rokii runs the plugin. Plugin code does not send these. */
import type { Message } from './base'

export type Start = Message<'lifecycle'> & {
  type: 'start'
  modulePath: string
  settings: Record<string, unknown>
  /** Ids of the settings whose value Rust reads from the OS keyring */
  secretSettings?: string[]
}

export type Stop = Message<'lifecycle'> & { type: 'stop' }
/** Calls `search` */
export type Search = Message<'lifecycle'> & { type: 'search'; term: string }
/** Calls the `onSelect` of an item */
export type Select = Message<'lifecycle'> & { type: 'select'; callbackId: string }

export type LifecycleCommand = Start | Stop | Search | Select

/** A worker crashed or, without `pluginName`, the whole Bun host did */
export type Exit = { channel: 'lifecycle'; type: 'exit'; pluginName?: string; error?: string }
