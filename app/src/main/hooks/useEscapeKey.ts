import { clearSearchBar, focusSearchBar } from '@rokii/ui'
import { useEffect } from 'react'
import { useHashLocation } from 'wouter/use-hash-location'
import { useNavigationStore } from '@/stores/NavigationStore'

/** Escape goes back: from a page or an app to the home list, and there it clears the term */
export const useEscapeKey = () => {
  const [location, navigate] = useHashLocation()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()

      if (location !== '/') return navigate('/')

      const { stack, back } = useNavigationStore.getState()
      if (stack.length > 0) return back()

      clearSearchBar()
      focusSearchBar()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [location, navigate])
}
