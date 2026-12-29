import { useEffect } from 'react'
import { CORE_SOURCES, extensionsActions, rokiiActions } from '@/extensions/core'
import { AppsIndexer } from '@/services/AppsIndexer'
import { REFRESH_RESULTS_EVENT } from '@/services/plugin-runtime/events'
import { pluginRepository } from '@/services/plugins/repository'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { useInputStore } from '@/stores/InputStore'
import { useNavigationStore } from '@/stores/NavigationStore'

/** Limits how often a plugin can ask to run again */
const REFRESH_THROTTLE_MS = 200

const results = () => useGlobalResultsStore.getState()
const isHome = () => useNavigationStore.getState().stack.length === 0
const currentTerm = () => useInputStore.getState().term

const runPlugin = async (name: string, term: string) => {
  const plugin = pluginRepository.get(name)
  if (!plugin) return

  results().addActions(plugin.launcherItems, name)

  try {
    await plugin.search(term)
  } catch (error) {
    console.error(`Error running plugin: ${name}`, error)
  }
}

const showResults = (term: string) => {
  results().addActions(rokiiActions, CORE_SOURCES.rokii)
  AppsIndexer.addToHome(term).catch(error => console.error('Failed to list the apps', error))
  results().addActions(extensionsActions, CORE_SOURCES.extensions)

  for (const name of pluginRepository.names()) void runPlugin(name, term)
}

/** Fills the results of the home list, following the term and the plugins */
export const useHomeResults = () => {
  const term = useInputStore(s => s.term)
  const atHome = useNavigationStore(s => s.stack.length === 0)

  useEffect(() => {
    results().removeAllActions()
    if (atHome) showResults(term)

    return () => results().removeAllActions()
  }, [term, atHome])

  useEffect(() => pluginRepository.subscribe((change, name) => {
    if (change === 'removed') results().removeActionsFromExtension(name)
    else if (isHome()) void runPlugin(name, currentTerm())
  }), [])

  useEffect(() => {
    const timers = new Map<string, ReturnType<typeof setTimeout>>()

    const onRefresh = (event: Event) => {
      const { pluginName } = (event as CustomEvent<{ pluginName?: string }>).detail
      if (!pluginName || timers.has(pluginName)) return

      timers.set(pluginName, setTimeout(() => {
        timers.delete(pluginName)
        if (!isHome()) return
        results().removeActionsFromExtension(pluginName)
        void runPlugin(pluginName, currentTerm())
      }, REFRESH_THROTTLE_MS))
    }

    window.addEventListener(REFRESH_RESULTS_EVENT, onRefresh)
    return () => {
      window.removeEventListener(REFRESH_RESULTS_EVENT, onRefresh)
      timers.forEach(clearTimeout)
    }
  }, [])
}
