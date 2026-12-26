import { memo, useEffect, useRef } from 'react'
import { useHashLocation } from 'wouter/use-hash-location'

import { useSearchBarEventsSubscription } from '@/main/hooks/useSearchBarEventsSubscription'
import { useInputStore } from '@/stores/InputStore'
import { CHANNELS } from '@/common/constants/events'
import { useFocusSuscription } from '@/main/hooks/useFocusSuscription'
import { getParam } from '@/main/utils/getParam'

const SearchBar = () => {
  const [location] = useHashLocation()
  
  const term = useInputStore(s => s.term)
  const updateTerm = useInputStore(s => s.updateTerm)

  const mainInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    mainInput.current?.focus()
    const keepTerm = getParam("keepterm")
    if (keepTerm !== "true") {
      updateTerm('')
    }
  }, [location])

  useSearchBarEventsSubscription(mainInput)
  useFocusSuscription(mainInput, CHANNELS.FocusInput)

  return (
    <input
      id="main-input"
      spellCheck={false}
      autoFocus
      placeholder='Search in Rokii...'
      ref={mainInput}
      value={term}
      className="relative z-20 block h-10 w-full px-0 bg-transparent border-0 outline-none"
      style={{
        color: 'var(--foreground-color)',
        caretColor: 'var(--foreground-color)',
        fontSize: '20px',
        lineHeight: '40px',
        height: '40px',
        padding: 0,
        appearance: 'none',
        WebkitTextFillColor: 'var(--foreground-color)'
      }}
      onChange={(e) => updateTerm(e.target.value)}
    />
  )
}

const memoizedSearchBar = memo(SearchBar)

export { memoizedSearchBar as SearchBar }
