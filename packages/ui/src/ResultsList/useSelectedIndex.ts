import { useCallback, useEffect, useRef, useState } from 'react'
import type React from 'react'
import type { VirtuosoHandle } from 'react-virtuoso'
import type { VisualItem } from './types'

type UseSelectedIndexOptions<T> = {
  controlledSelectedIndex?: number
  visualItems: VisualItem<T>[]
  onSelect?: (item: T, index: number, event: KeyboardEvent) => void
  onAutocomplete?: (item: T, index: number) => void
  onSelectionChange?: (item: T | undefined, index: number) => void
  sidebarRef?: React.RefObject<HTMLElement>
}

export function useSelectedIndex<T>({
  controlledSelectedIndex,
  visualItems,
  onSelect,
  onAutocomplete,
  onSelectionChange,
  sidebarRef
}: UseSelectedIndexOptions<T>) {
  const [internalSelectedIndex, setInternalSelectedIndex] = useState(0)
  const selectedIndex = controlledSelectedIndex ?? internalSelectedIndex
  const listRef = useRef<VirtuosoHandle>(null)

  const setSelectedIndex = useCallback((index: number) => {
    if (controlledSelectedIndex === undefined) {
      setInternalSelectedIndex(index)
    }
    // Report -1 when the list is empty so consumers can clear selection state.
    onSelectionChange?.(visualItems[index]?.item, index)
  }, [controlledSelectedIndex, onSelectionChange, visualItems])

  // Reset selection whenever the visible item list changes, including when
  // grouping or filtering alters the order.
  useEffect(() => {
    setSelectedIndex(visualItems.length === 0 ? -1 : 0)
  }, [visualItems])

  useEffect(() => {
    if (selectedIndex >= 0 && selectedIndex < visualItems.length) {
      listRef.current?.scrollIntoView({
        index: selectedIndex,
        behavior: 'smooth'
      })
    }
  }, [selectedIndex, visualItems.length])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (visualItems.length === 0) return
      const currentItem = visualItems[selectedIndex]
      if (!currentItem) return

      if (event.key === 'Tab') {
        if (sidebarRef?.current) {
          if (sidebarRef.current.contains(document.activeElement)) return

          const firstFocusable = sidebarRef.current.querySelector<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )

          if (firstFocusable) {
            event.preventDefault()
            firstFocusable.focus()
            return
          }

          event.preventDefault()
          sidebarRef.current.focus()
          return
        }
        if (!onAutocomplete) return
        event.preventDefault()
        onAutocomplete(currentItem.item, selectedIndex)
        return
      }

      if (sidebarRef?.current?.contains(document.activeElement)) {
        return
      }

      if (event.key === 'Enter' && onSelect) {
        onSelect(currentItem.item, selectedIndex, event)
        return
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSelectedIndex(selectedIndex + 1 < visualItems.length ? selectedIndex + 1 : 0)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSelectedIndex(selectedIndex - 1 >= 0 ? selectedIndex - 1 : visualItems.length - 1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onAutocomplete, onSelect, selectedIndex, setSelectedIndex, visualItems])

  return { listRef, selectedIndex, setSelectedIndex }
}
