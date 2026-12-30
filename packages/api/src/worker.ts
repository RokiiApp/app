/** API of plugin workers, which run in Bun. Use Bun and Node APIs for everything else. */
import { getBridgeFor } from './shared/bridge'
import { createRemote } from './shared/remote'
import type { Methods, PluginDefinition } from './shared/types'

export * from './capabilities'
export { secrets } from './secrets'
export type { WorkerBridge } from './shared/bridge'
export type { IconPath, Item, ItemAction, ItemDetails, Methods, PluginDefinition, Remote, SearchResults } from './shared/types'

/** The default export of a worker */
export const definePlugin = <M extends Methods>(plugin: PluginDefinition<M>) => plugin

/**
 * Call the functions that the open app of your plugin gave to `expose()`.
 * Calls fail if no app is open.
 *
 * ```ts
 * import type { methods } from './my-app'
 * const confirmed = await getApp<typeof methods>().confirm('Delete?')
 * ```
 */
export const getApp = <M extends Methods>() =>
  createRemote<M>((method, args) => getBridgeFor('worker').callApp(method, args))
