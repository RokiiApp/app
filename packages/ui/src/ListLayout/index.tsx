import React, { useEffect, useRef, useState } from 'react'
import styles from './styles.module.css'

export { ListItem } from '../ListItem'
export type { ListItemProps } from '../ListItem'

export const LIST_LAYOUT_EVENTS = {
  clearInput: 'clear-input',
  showTerm: 'show-term',
  focusInput: 'focus-input'
} as const

export const setSearchTerm = (term: string) => {
  window.dispatchEvent(
    new CustomEvent(LIST_LAYOUT_EVENTS.showTerm, { detail: term })
  )
}

export const focusSearchBar = () => {
  window.dispatchEvent(
    new Event(LIST_LAYOUT_EVENTS.focusInput)
  )
}

export const clearSearchBar = () => {
  window.dispatchEvent(
    new Event(LIST_LAYOUT_EVENTS.clearInput)
  )
}

export interface ListProps {
  searchText?: string
  onSearchTextChange?: (text: string) => void
  hideSearchBar?: boolean
  autocompleteText?: string
  onBack?: () => void
  canGoBack?: boolean
  selectOnShow?: boolean
  sidebar?: React.ReactNode
  /** Shown at the right of the search bar */
  searchBarEnd?: React.ReactNode
  children: React.ReactNode
}

export type ListLayoutProps = ListProps

export const ListLayout = ({
  searchText,
  onSearchTextChange,
  hideSearchBar,
  autocompleteText,
  onBack,
  canGoBack,
  selectOnShow = false,
  sidebar,
  searchBarEnd,
  children
}: ListProps) => {
  const [internalText, setInternalText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const onSearchTextChangeRef = useRef(onSearchTextChange)
  onSearchTextChangeRef.current = onSearchTextChange
  const value = searchText ?? internalText

  const handleChange = (text: string) => {
    if (searchText === undefined) {
      setInternalText(text)
    }

    onSearchTextChangeRef.current?.(text)
  }

  const shouldHideSearchBar = hideSearchBar
  const shouldShowBackButton = canGoBack === true || (canGoBack === undefined && onBack !== undefined)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleClearInput = () => handleChange('')
    const handleShowTerm = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      if (typeof detail === 'string') {
        handleChange(detail)
        // A long term set from code would stay scrolled at its start. Waits for it to be rendered
        requestAnimationFrame(() => {
          const input = inputRef.current
          if (!input) return
          input.setSelectionRange(input.value.length, input.value.length)
          input.scrollLeft = input.scrollWidth
        })
      }
    }
    const handleFocusInput = () => {
      inputRef.current?.focus()
      if (selectOnShow) {
        inputRef.current?.select()
      }
    }

    window.addEventListener(LIST_LAYOUT_EVENTS.clearInput, handleClearInput)
    window.addEventListener(LIST_LAYOUT_EVENTS.showTerm, handleShowTerm)
    window.addEventListener(LIST_LAYOUT_EVENTS.focusInput, handleFocusInput)
    window.addEventListener('focus', handleFocusInput)

    return () => {
      window.removeEventListener(LIST_LAYOUT_EVENTS.clearInput, handleClearInput)
      window.removeEventListener(LIST_LAYOUT_EVENTS.showTerm, handleShowTerm)
      window.removeEventListener(LIST_LAYOUT_EVENTS.focusInput, handleFocusInput)
      window.removeEventListener('focus', handleFocusInput)
    }
  }, [selectOnShow])

  return (
    <div
      className={styles.layout}
      style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', minHeight: 0 }}
      data-tauri-drag-region
    >
      {!shouldHideSearchBar && (
        <section
          className={styles.searchBar}
          style={{
            display: 'flex',
            alignItems: 'center',
            flex: '0 0 56px',
            height: 56,
            width: '100%',
            padding: '0 12px',
            overflow: 'hidden'
          }}
          data-tauri-drag-region
        >
          <div
            className={styles.searchBarContent}
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minWidth: 0, height: 40 }}
          >
            {shouldShowBackButton && onBack && (
              <button
                type="button"
                aria-label="Back"
                className={styles.backButton}
                onClick={onBack}
              >
                <svg aria-hidden="true" className={styles.backIcon} viewBox="0 0 24 24" fill="none">
                  <path d="m14.5 5-7 7 7 7M8 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            <div className={styles.inputContainer} style={{ position: 'relative', flex: 1, minWidth: 0, height: 40 }}>
              {autocompleteText && (
                <input
                  tabIndex={-1}
                  disabled
                  value={autocompleteText}
                  className={styles.autocomplete}
                />
              )}
              <input
                id="main-input"
                ref={inputRef}
                spellCheck={false}
                autoFocus
                placeholder="Search in Rokii..."
                value={value}
                className={styles.input}
                onChange={(event) => handleChange(event.target.value)}
              />
            </div>
            {searchBarEnd}
          </div>
        </section>
      )}
      <div
        className={styles.results}
        style={{ minHeight: 0, flex: 1, padding: 8, overflow: 'hidden' }}
      >
        {sidebar ? (
          <div className="flex h-full w-full min-h-0">
            <div className="h-full min-w-0" style={{ width: '60%', flex: '0 0 60%' }}>{children}</div>
            <aside
              className="h-full min-w-0 overflow-auto border-l border-[var(--control-border)] px-4 py-3"
              style={{ width: '40%', flex: '0 0 40%' }}
              aria-label="Details"
            >
              {sidebar}
            </aside>
          </div>
        ) : children}
      </div>
    </div>
  )
}
