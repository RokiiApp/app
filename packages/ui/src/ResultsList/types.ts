import type React from 'react'

export type ResultsListProps<T> = {
  items: T[]
  itemContent: (item: T, index: number, isSelected: boolean) => React.ReactNode
  sidebar?: React.ReactNode | ((item: T | undefined, index: number) => React.ReactNode)
  getItemKey?: (item: T, index: number) => React.Key
  getItemGroup?: (item: T) => string | undefined
  onSelect?: (item: T, index: number, event: KeyboardEvent) => void
  onAutocomplete?: (item: T, index: number) => void
  onSelectionChange?: (item: T | undefined, index: number) => void
  selectedIndex?: number
  className?: string
  overscan?: number
  emptyContent?: React.ReactNode
}

export type VisualItem<T> = {
  item: T
  originalIndex: number
}

export type GroupedItems<T> = {
  group: string
  items: Array<VisualItem<T> & { visualIndex: number }>
}
