import { getBridge } from '../shared/bridge'

/** The screens of your plugin */
export const apps = {
  open: (appId: string, props?: Record<string, unknown>) => getBridge().call('apps.open', [appId, props]),
  /** Go back from the current app */
  close: () => getBridge().call('apps.close', [])
}
