import { NavigationContext, type Navigation } from '@rokii/api'
import { createContext, PropsWithChildren, ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { send } from '@/common/ipc'
import { CHANNELS } from '@/common/constants/events'

type RokiiNavigationProviderProps = PropsWithChildren<{
  initial: ReactNode
}>

type RokiiNavigationState = Navigation & {
  stack: ReactNode[]
}

const RokiiNavigationStateContext = createContext<RokiiNavigationState | null>(null)

export const useRokiiNavigation = (): RokiiNavigationState => {
  const navigation = useContext(RokiiNavigationStateContext)
  if (!navigation) {
    throw new Error("useRokiiNavigation must be used within a RokiiNavigationProvider")
  }
  return navigation
}

export const RokiiNavigationProvider = ({ children, initial }: RokiiNavigationProviderProps) => {
  const [stack, setStack] = useState<ReactNode[]>([initial])

  const publicNavigation = useMemo<Navigation>(() => ({
    push: (element) => setStack((current) => [...current, element]),
    pop: () => setStack((current) => current.length > 1 ? current.slice(0, -1) : current)
  }), [])

  const launcherNavigation = useMemo<RokiiNavigationState>(() => ({
    stack,
    push: publicNavigation.push,
    pop: publicNavigation.pop
  }), [stack, publicNavigation])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return

      event.preventDefault()

      if (stack.length > 1) {
        setStack((current) => current.length > 1 ? current.slice(0, -1) : current)
        return
      }

      send(CHANNELS.ClearInput)
      send(CHANNELS.FocusInput)
    }

    window.addEventListener('keydown', onKeyDown)
    
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stack])

  return (
    <RokiiNavigationStateContext.Provider value={launcherNavigation}>
      <NavigationContext.Provider value={publicNavigation}>
        {children}
      </NavigationContext.Provider>
    </RokiiNavigationStateContext.Provider>
  )
}
