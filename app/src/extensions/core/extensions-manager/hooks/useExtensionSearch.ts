import { useMemo } from 'react'
import { ExtensionManagerItem } from '../types'

export const useExtensionSearch = (items: ExtensionManagerItem[], term: string) => {
    return useMemo(() => {
        const normalizedTerm = term.trim().toLowerCase()
        if (!normalizedTerm) return items

        return items.filter((item) =>
            item.title.toLowerCase().includes(normalizedTerm)
            || item.subtitle.toLowerCase().includes(normalizedTerm)
            || item.keyword.some(keyword => keyword.toLowerCase().includes(normalizedTerm))
            || item.group?.toLowerCase().includes(normalizedTerm)
        )
    }, [items, term])
}
