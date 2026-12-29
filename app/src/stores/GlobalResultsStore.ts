import { create } from 'zustand'
import type { Item } from '@/common/item'
import { toResult, type Result } from '@/entities/result'
import { pluginRepository } from '@/services/plugins/repository'

type ResultsStore = {
  actionsMap: Map<string, Result>
  /** The results of the home list, sorted */
  actions: Result[]
  addActions: (items: Item[], extensionName: string) => void
  removeAction: (id: string) => void
  removeActionsFromExtension: (extensionName: string) => void
  removeAllActions: () => void
}

const withActions = (actionsMap: Map<string, Result>) => ({
  actionsMap,
  actions: [...actionsMap.values()].sort((a, b) => a.order < b.order ? -1 : 1)
})

export const useGlobalResultsStore = create<ResultsStore>((set) => ({
  actionsMap: new Map(),
  actions: [],

  addActions: (items, extensionName) => {
    // Core sources are not plugins: their icons are URLs already
    const plugin = pluginRepository.get(extensionName)
    const pluginIcon = plugin?.resolveIcon(plugin.icon)
    const results = items.map(item => toResult(
      plugin ? { ...item, icon: plugin.resolveIcon(item.icon) } : item,
      extensionName,
      pluginIcon
    ))

    set(({ actionsMap }) => withActions(new Map([
      ...actionsMap,
      ...results.map(result => [result.id, result] as const)
    ])))
  },

  removeAction: (id) => set(({ actionsMap }) => {
    const remaining = new Map(actionsMap)
    remaining.delete(id)
    return withActions(remaining)
  }),

  removeActionsFromExtension: (extensionName) => set(({ actionsMap }) =>
    withActions(new Map([...actionsMap].filter(([, result]) => result.extension !== extensionName)))),

  removeAllActions: () => set(withActions(new Map()))
}))
