import type React from 'react'
import type { VisualItem } from './types'

type ResultRowProps<T> = {
  entry: VisualItem<T>
  visualIndex: number
  isSelected: boolean
  itemContent: (item: T, index: number, isSelected: boolean) => React.ReactNode
}

export function ResultRow<T>({
  entry,
  visualIndex,
  isSelected,
  itemContent
}: ResultRowProps<T>) {
  return (
    <div>
      {itemContent(entry.item, visualIndex, isSelected)}
    </div>
  )
}
