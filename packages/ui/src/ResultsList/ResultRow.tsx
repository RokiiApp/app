import type React from 'react'
import type { VisualItem } from './types'

type ResultRowProps<T> = {
  entry: VisualItem<T>
  visualIndex: number
  isSelected: boolean
  itemContent: (item: T, index: number, isSelected: boolean) => React.ReactNode
  onMouseEnter?: () => void
}

export function ResultRow<T>({
  entry,
  visualIndex,
  isSelected,
  itemContent,
  onMouseEnter
}: ResultRowProps<T>) {
  return (
    <div onMouseEnter={onMouseEnter}>
      {itemContent(entry.item, visualIndex, isSelected)}
    </div>
  )
}
