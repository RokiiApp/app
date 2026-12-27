import { create } from 'zustand'

export interface InputStore {
  /** Search term in main input */
  term: string
  /** Update the term */
  updateTerm: (term: string) => void
  /** Clear the term and return the previous one */
  clearTerm: () => string
}

export const useInputStore = create<InputStore>((set) => ({
  term: '',
  updateTerm: (term) => set({ term }),
  
  clearTerm: () => {
    let previousTerm = ''
    set((state) => {
      previousTerm = state.term
      return { term: '' }
    })
    return previousTerm
  }
}))
