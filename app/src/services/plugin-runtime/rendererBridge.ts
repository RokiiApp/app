import type { Methods, RendererBridge } from '@rokii/api/renderer'
import { settingValues, useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { runCapability } from './capabilities'
import { PluginRuntime } from './PluginRuntime'

/** Functions exposed by the apps which are open now, by plugin */
const openApps = new Map<string, Set<Methods>>()

/** Calls a function exposed by an open app of the plugin */
export const callApp = async (pluginName: string, method: string, args: unknown[]) => {
  for (const methods of openApps.get(pluginName) ?? []) {
    if (Object.hasOwn(methods, method)) return await methods[method]!(...args)
  }
  throw new Error(`No open app of "${pluginName}" exposes "${method}"`)
}

/** The bridge of one loaded app bundle. Its functions are reachable while it is rendered. */
export const createAppBridge = (pluginName: string) => {
  const exposed: Methods = {}

  const bridge: RendererBridge = {
    environment: 'renderer',
    call: async (capability, args, onEvent) =>
      runCapability(capability, args, { pluginName, emit: event => onEvent?.(event) }),
    getSettings: () => settingValues(useExtensionSettings.getState().getAllFromExtension(pluginName)),
    callWorker: (method, args) => PluginRuntime.call(pluginName, method, args),
    expose: methods => {
      Object.assign(exposed, methods)
      return () => {
        for (const name of Object.keys(methods)) delete exposed[name]
      }
    }
  }

  return {
    bridge,
    /** Makes the exposed functions callable until the returned function is called */
    activate: () => {
      const apps = openApps.get(pluginName) ?? new Set()
      openApps.set(pluginName, apps.add(exposed))
      return () => { apps.delete(exposed) }
    }
  }
}
