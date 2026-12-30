import { clearSearchBar, focusSearchBar, setSearchTerm } from '@rokii/ui'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { REFRESH_RESULTS_EVENT } from '../../events'
import type { DomainHandlers } from './types'

export const launcherHandlers: DomainHandlers<'launcher'> = {
  'launcher.hide': () => getCurrentWindow().hide(),
  'launcher.setSearchTerm': async ([term]) => setSearchTerm(term),
  'launcher.focusSearchBar': async () => focusSearchBar(),
  'launcher.clearSearchBar': async () => clearSearchBar(),
  'launcher.refresh': async (_args, { pluginName }) => {
    window.dispatchEvent(new CustomEvent(REFRESH_RESULTS_EVENT, { detail: { pluginName } }))
  }
}
