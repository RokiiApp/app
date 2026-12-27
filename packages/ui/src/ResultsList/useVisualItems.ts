import { useMemo } from 'react'
import type { GroupedItems, VisualItem } from './types'

export function useVisualItems<T>(
  items: T[],
  getItemGroup?: (item: T) => string | undefined
) {
  const groupNames = useMemo(() => {
    if (!getItemGroup) return []

    // Empty group names are rendered first so ungrouped items remain easy to find.
    return Array.from(new Set(items.map(item => getItemGroup(item) || '').sort((a, b) => {
      if (a === '') return -1
      if (b === '') return 1
      return a.localeCompare(b)
    })))
  }, [getItemGroup, items])

  const visualItems = useMemo<VisualItem<T>[]>(() => {
    if (groupNames.length === 0) {
      return items.map((item, originalIndex) => ({ item, originalIndex }))
    }

    // Store the original index alongside each item because grouping changes
    // the order returned to consumers and Virtuoso renders.
    return groupNames.flatMap(group =>
      items
        .map((item, originalIndex) => ({ item, originalIndex }))
        .filter(({ item }) => (getItemGroup?.(item) || '') === group)
    )
  }, [getItemGroup, groupNames, items])

  const groupedItems = useMemo<GroupedItems<T>[]>(
    () => groupNames.map(group => ({
      group,
      items: visualItems
        .map((entry, visualIndex) => ({ ...entry, visualIndex }))
        .filter(({ item }) => (getItemGroup?.(item) || '') === group)
    })),
    [getItemGroup, groupNames, visualItems]
  )

  return { groupNames, visualItems, groupedItems }
}
