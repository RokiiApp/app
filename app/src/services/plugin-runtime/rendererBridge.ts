import type { Methods, RendererBridge } from '@rokii/api/renderer'
import { publicSettingValues, useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { runCapability } from './api/capabilities'
import { callWorker, openToWorker } from './internal'

/** The bridge of one loaded app bundle. Its functions are reachable while it is rendered. */
export const createAppBridge = (pluginName: string) => {
  const exposed: Methods = {}

  const bridge: RendererBridge = {
    environment: 'renderer',
    call: async (capability, args, onEvent) =>
      runCapability(capability, args, { pluginName, emit: event => onEvent?.(event) }),
    getSettings: () => publicSettingValues(useExtensionSettings.getState().getAllFromExtension(pluginName)),
    callWorker: (method, args) => callWorker(pluginName, method, args),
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
    activate: () => openToWorker(pluginName, exposed)
  }
}
