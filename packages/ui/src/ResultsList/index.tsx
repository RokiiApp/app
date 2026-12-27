import { GroupedVirtuoso, Virtuoso } from 'react-virtuoso'
import { ResultRow } from './ResultRow'
import type { ResultsListProps } from './types'
import { useSelectedIndex } from './useSelectedIndex'
import { useVisualItems } from './useVisualItems'

export type { ResultsListProps } from './types'

export const ResultsList = <T,>({
  items,
  itemContent,
  getItemKey,
  getItemGroup,
  onSelect,
  onAutocomplete,
  onSelectionChange,
  selectedIndex: controlledSelectedIndex,
  className,
  overscan = 5,
  emptyContent = null
}: ResultsListProps<T>) => {
  const { groupNames, visualItems, groupedItems } = useVisualItems(items, getItemGroup)
  const { listRef, selectedIndex } = useSelectedIndex({
    controlledSelectedIndex,
    visualItems,
    onSelect,
    onAutocomplete,
    onSelectionChange
  })

  if (visualItems.length === 0) return <>{emptyContent}</>

  const renderItem = (visualIndex: number) => {
    const entry = visualItems[visualIndex]
    if (!entry) return null

    return (
      <ResultRow
        entry={entry}
        visualIndex={visualIndex}
        isSelected={selectedIndex === visualIndex}
        itemContent={itemContent}
      />
    )
  }

  if (groupNames.length === 0) {
    return (
      <Virtuoso
        ref={listRef}
        fixedItemHeight={48}
        className={className ?? 'h-full'}
        overscan={overscan}
        tabIndex={-1}
        computeItemKey={getItemKey
          ? (index) => {
              const entry = visualItems[index]
              return entry ? getItemKey(entry.item, index) : index
            }
          : undefined}
        totalCount={visualItems.length}
        itemContent={renderItem}
      />
    )
  }

  const groupCounts = groupedItems.map(({ items: grouped }) => grouped.length)

  return (
    <GroupedVirtuoso
      ref={listRef}
      className={className ?? 'h-full'}
      groupCounts={groupCounts}
      tabIndex={-1}
      overscan={overscan}
      groupContent={(groupIndex) => {
        const group = groupedItems[groupIndex]?.group
        if (!group) return null
        return (
          <div className="bg-transparent px-1 backdrop-blur-xl border-none mb-0 font-bold pb-2 rounded-t">
            {group}
          </div>
        )
      }}
      itemContent={(flatIndex) => {
        // GroupedVirtuoso provides one flat index; translate it back to the
        // corresponding visual index used by selection and item rendering.
        let offset = flatIndex
        for (const grouped of groupedItems) {
          if (offset < grouped.items.length) {
            const { visualIndex } = grouped.items[offset]
            return renderItem(visualIndex)
          }
          offset -= grouped.items.length
        }
        return null
      }}
    />
  )
}
