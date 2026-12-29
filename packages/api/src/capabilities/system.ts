import { getBridge } from '../shared/bridge'

/** The desktop of the user */
export const system = {
  /** Open a URL in the default browser */
  openUrl: (url: string) => getBridge().call('system.openUrl', [url]),
  
  /** Open a path in the file explorer */
  revealPath: (path: string) => getBridge().call('system.revealPath', [path])
}
