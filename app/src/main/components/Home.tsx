import { useMemo } from 'react'
import { ListItem, ListLayout, ResultsList, setSearchTerm } from '@rokii/ui'
import { filterResults } from '@/entities/matching'
import { selectResult, type Result } from '@/entities/result'
import { useAutocomplete } from '@/main/hooks/useAutocomplete'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { useInputStore } from '@/stores/InputStore'
import { useRokiiSettings } from '@/stores/rokii-settings'
import { MicButton } from './MicButton'

// Declared outside of the component: a new function on each render would reset the selection
const getGroup = (result: Result) => result.fallback ? 'Other' : undefined

export const Home = () => {
  const actions = useGlobalResultsStore(s => s.actions)
  const term = useInputStore(s => s.term)
  const updateTerm = useInputStore(s => s.updateTerm)
  const clearTerm = useInputStore(s => s.clearTerm)
  const selectOnShow = useRokiiSettings(s => s.selectOnShow)
  const { value: autocompleteText, requestAutocomplete } = useAutocomplete()

  const results = useMemo(() => filterResults(actions, term), [actions, term])

  return (
    <ListLayout
      searchText={term}
      onSearchTextChange={updateTerm}
      autocompleteText={autocompleteText}
      selectOnShow={selectOnShow.value}
      searchBarEnd={<MicButton />}
    >
      <ResultsList
        items={results}
        getItemKey={(result) => result.id}
        getItemGroup={getGroup}
        onAutocomplete={({ autocomplete }) => {
          // What was typed after it, such as arguments, must not be erased
          if (!term.toLowerCase().startsWith(autocomplete.toLowerCase())) setSearchTerm(autocomplete)
        }}
        onSelectionChange={(result) => {
          requestAutocomplete(result?.autocomplete ?? '')
        }}
        onSelect={(result, _index, event) => {
          // Opening a view leaves the home list: start over when coming back
          if (result.open || result.page) clearTerm()
          void selectResult(result, event, term)
        }}
        itemContent={(result, _index, isSelected) => (
          <ListItem
            isSelected={isSelected}
            icon={result.icon}
            title={result.title}
            subtitle={result.subtitle}
            extension={result.extension}
          />
        )}
      />
    </ListLayout>
  )
}
