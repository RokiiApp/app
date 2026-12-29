import { getBridge } from '../shared/bridge'

/** The Rokii window and its search bar */
export const launcher = {
  hide: () => getBridge().call('launcher.hide', []),
  setSearchTerm: (term: string) => getBridge().call('launcher.setSearchTerm', [term]),
  focusSearchBar: () => getBridge().call('launcher.focusSearchBar', []),
  clearSearchBar: () => getBridge().call('launcher.clearSearchBar', []),
  /** Make Rokii call `search` again. Do not call it from `search`. */
  refresh: () => getBridge().call('launcher.refresh', [])
}
