import escapeStringRegexp from 'escape-string-regexp'
import { useCallback, useState } from 'react'
import { useInputStore } from '@/stores/InputStore'

/**
 * The suggestion to show behind the term, if it starts with it.
 * The case of the term is kept, to avoid overlapping the input text.
 */
const getAutocompleteValue = (suggestion: string, term: string): string => {
  if (term === '') return ''

  const regexp = new RegExp(`^${escapeStringRegexp(term)}`, 'i')
  return regexp.test(suggestion) ? suggestion.replace(regexp, term) : ''
}

export const useAutocomplete = () => {
  const term = useInputStore(s => s.term)
  const [value, setValue] = useState('')

  const requestAutocomplete = useCallback((suggestion: string) => {
    setValue(getAutocompleteValue(suggestion, term))
  }, [term])

  return { value, requestAutocomplete }
}
