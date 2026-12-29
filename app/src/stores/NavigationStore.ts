import { create } from 'zustand'

export type OpenApp = {
  extensionName: string
  appId: string
  /** The term when the app was opened */
  previousTerm: string
  props?: Record<string, unknown>
}

type NavigationStore = {
  /** Open plugin apps, the last one being visible. Empty on the home list */
  stack: OpenApp[]
  open: (app: OpenApp) => void
  back: () => void
}

export const useNavigationStore = create<NavigationStore>((set) => ({
  stack: [],
  open: app => set(({ stack }) => ({ stack: [...stack, app] })),
  back: () => set(({ stack }) => ({ stack: stack.slice(0, -1) }))
}))
