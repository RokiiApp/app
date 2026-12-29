/** API of plugin apps, which run in the Rokii window */
import { getBridgeFor } from './shared/bridge'
import { createRemote } from './shared/remote'
import type { AppRender, Methods, PluginDefinition } from './shared/types'

export * from './capabilities'
export type { RendererBridge } from './shared/bridge'
export type { AppContext, AppRender, Methods, Remote } from './shared/types'

/** The default export of an app */
export const defineApp = <P = Record<string, unknown>>(render: AppRender<P>) => render

/**
 * Call the `methods` of your worker.
 *
 * ```ts
 * import type plugin from './worker'
 * const todos = await getWorker<typeof plugin>().getTodos()
 * ```
 */
export const getWorker = <P extends PluginDefinition<any>>() =>
  createRemote<NonNullable<P['methods']>>((method, args) => getBridgeFor('renderer').callWorker(method, args))

/**
 * Let your worker call these functions with `getApp()` while the app is open.
 * Returns a function which removes them.
 */
export const expose = (methods: Methods) => getBridgeFor('renderer').expose(methods)
