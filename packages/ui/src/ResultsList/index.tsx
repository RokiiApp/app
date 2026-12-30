import { GroupedVirtuoso, Virtuoso } from 'react-virtuoso'
import { useRef } from 'react'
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
  sidebar,
  className,
  overscan = 5,
  emptyContent = null
}: ResultsListProps<T>) => {
  const { groupNames, visualItems, groupedItems } = useVisualItems(items, getItemGroup)
  const sidebarRef = useRef<HTMLElement>(null)
  const { listRef, selectedIndex, setSelectedIndex } = useSelectedIndex({
    controlledSelectedIndex,
    visualItems,
    onSelect,
    onAutocomplete,
    onSelectionChange,
    sidebarRef
  })

  const sidebarValue = sidebar
  const sidebarContent = typeof sidebarValue === 'function'
    ? sidebarValue(visualItems[selectedIndex]?.item, selectedIndex)
    : sidebarValue

  const listClassName = sidebarValue
    ? 'h-full min-w-0'
    : `h-full w-full min-w-0 ${className ?? ''}`.trim()
  const listStyle = sidebarValue
    ? { width: '60%', flex: '0 0 60%', minWidth: 0, height: '100%' }
    : undefined
  const sidebarElement = sidebarValue
    ? (
        <aside
          ref={sidebarRef}
          className="h-full min-w-0 overflow-auto border-l border-[var(--control-border)] px-4 py-3"
          style={{ width: '40%', flex: '0 0 40%' }}
          aria-label="Selected item details"
        >
          {sidebarContent}
        </aside>
      )
    : null

  if (visualItems.length === 0) {
    if (!sidebarValue) return <>{emptyContent}</>
    return (
      <div className="flex h-full w-full min-h-0">
        <div className="h-full min-w-0" style={{ width: '60%', flex: '0 0 60%' }}>{emptyContent}</div>
        {sidebarElement}
      </div>
    )
  }

  const renderItem = (visualIndex: number) => {
    const entry = visualItems[visualIndex]
    if (!entry) return null

    return (
      <ResultRow
        entry={entry}
        visualIndex={visualIndex}
        isSelected={selectedIndex === visualIndex}
        itemContent={itemContent}
        onMouseEnter={() => setSelectedIndex?.(visualIndex)}
      />
    )
  }

  if (groupNames.length === 0) {
    if (!sidebarValue) {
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

    return (
      <div className="flex h-full w-full min-h-0">
        <Virtuoso
          ref={listRef}
          fixedItemHeight={48}
          className={listClassName}
          style={listStyle}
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
        {sidebarElement}
      </div>
    )
  }

  // Virtuoso does not accept elements without height, as ungrouped items would have
  const renderHeader = (group?: string) => {
    if (!group) return <div style={{ height: 1 }} />

    return (
      <div
        className="backdrop-blur-xl"
        style={{ padding: '12px 8px 8px', fontSize: 13, fontWeight: 400, lineHeight: '18px', color: 'var(--secondary-font-color)', opacity: 0.7 }}
      >
        {group}
      </div>
    )
  }

  const groupCounts = groupedItems.map(({ items: grouped }) => grouped.length)

  if (!sidebarValue) {
    return (
      <GroupedVirtuoso
        ref={listRef}
        className={className ?? 'h-full'}
        groupCounts={groupCounts}
        tabIndex={-1}
        overscan={overscan}
        groupContent={(groupIndex) => {
          return renderHeader(groupedItems[groupIndex]?.group)
        }}
        itemContent={(flatIndex) => {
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

  return (
    <div className="flex h-full w-full min-h-0">
      <GroupedVirtuoso
        ref={listRef}
        className={listClassName}
        style={listStyle}
        groupCounts={groupCounts}
        tabIndex={-1}
        overscan={overscan}
        groupContent={(groupIndex) => {
          return renderHeader(groupedItems[groupIndex]?.group)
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
      {sidebarElement}
    </div>
  )
}
