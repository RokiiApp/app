import { invoke } from '@tauri-apps/api/core'
import type { Item } from '@/common/item'
import { CORE_SOURCES } from '@/extensions/core'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { useInputStore } from '@/stores/InputStore'
import { setSearchTerm } from '@rokii/ui'

/** Hidden term which offers to index the apps again */
const REFRESH_TERM = 'apps refresh'

let apps: Item[] = []
let indexing: Promise<void> | undefined

const detectApps = async (): Promise<Item[]> => {
  // One line with the name of each app, followed by one with its id
  const lines = (await invoke<string>('get_installed_apps'))
    .split('\n').map(line => line.trim()).filter(line => line.length > 0)

  const entries = await Promise.all(Array.from({ length: Math.floor(lines.length / 2) }, async (_, index) => {
    const title = lines[index * 2]!
    const appId = lines[index * 2 + 1]!
    const icon = await invoke<string>('get_file_icon', { filePath: appId }).catch(() => '')

    return { title, icon, run: () => { void invoke('open_app_by_id', { appId }) } }
  }))

  // Apps are unique by name
  return [...new Map(entries.map(app => [app.title, app])).values()]
}

/** Detects the installed apps again. Concurrent calls share the work */
const index = () => indexing ??= detectApps()
  .then(found => { apps = found })
  .finally(() => { indexing = undefined })

const show = (items: Item[]) => useGlobalResultsStore.getState().addActions(items, CORE_SOURCES.apps)

const refreshAction: Item = {
  id: 'refresh',
  title: 'Refresh apps list',
  keywords: [REFRESH_TERM, 'refresh'],
  run: async event => {
    event.preventDefault()
    show([{ id: 'refresh', title: 'Refreshing apps list...', subtitle: 'This might take a while' }])
    await index()
    setSearchTerm('')
  }
}

export const AppsIndexer = {
  index,

  /** Adds the apps to the home list, indexing them first if none are known */
  async addToHome(term: string) {
    if (term === REFRESH_TERM) return show([refreshAction])

    if (apps.length === 0) {
      await index()
      // A newer term takes care of itself
      if (useInputStore.getState().term !== term) return
    }

    show(apps)
  }
}
