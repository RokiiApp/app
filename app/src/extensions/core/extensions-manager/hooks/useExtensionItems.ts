import { useMemo } from 'react'
import { ExtensionInfo, ExtensionManagerItem } from '../types'
import { categorizeExtensions } from '../utils/categorizePlugins'
import { pluginToResult } from '../utils/pluginToResult'

export const useExtensionItems = (extensions: ExtensionInfo[]) => {
    return useMemo(() => {
        const items: ExtensionManagerItem[] = []
        const categorized = categorizeExtensions(extensions)

        for (const [category, plugins] of Object.entries(categorized)) {
            if (plugins) {
                items.push(...plugins.map(plugin => pluginToResult(plugin, category)))
            }
        }

        return items
    }, [extensions])
}
