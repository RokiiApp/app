import { createContext, PropsWithChildren, useContext } from 'react'
import { useAppLifecycle } from '@/main/hooks/useRunPlugins'

type AppContextValue = Record<string, never>

const AppContext = createContext<AppContextValue>({})

export const AppContextProvider = ({ children }: PropsWithChildren) => {
  useAppLifecycle()

  return (
    <AppContext.Provider value={{}}>
      {children}
    </AppContext.Provider>
  )
}

export const useAppContext = () => useContext(AppContext)
