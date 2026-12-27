import { Item } from '@rokii/api'
import { useMemo } from 'react'

export const useExtensionSearch = (items: Item[], term: string) => {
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
