import { Item } from '@rokii/api'
import { useMemo } from 'react'
import { ExtensionInfo } from '../types'
import { categorizeExtensions } from '../utils/categorizePlugins'
import { pluginToResult } from '../utils/pluginToResult'

export const useExtensionItems = (extensions: ExtensionInfo[]) => {
    return useMemo(() => {
        const items: Item[] = []
        const categorized = categorizeExtensions(extensions)

        for (const [category, plugins] of Object.entries(categorized)) {
            if (plugins) {
                items.push(...plugins.map(plugin => pluginToResult(plugin, category)))
            }
        }

        return items
    }, [extensions])
}
