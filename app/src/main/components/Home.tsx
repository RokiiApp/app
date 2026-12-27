import { memo } from 'react'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'

import { ResultsList } from '@/main/components/ResultsList'
import { ListLayout } from '@rokii/ui'
import { useInputStore } from '@/stores/InputStore'
import { useAutocomplete } from '@/main/hooks/useAutocomplete'
import { useRokiiNavigation } from '@/main/context/NavigationContext'
import { useRokiiSettings } from '@/stores/rokii-settings'

const Home = () => {
  const results = useGlobalResultsStore((s) => s.actions)
  const term = useInputStore((state) => state.term)
  const updateTerm = useInputStore((state) => state.updateTerm)
  const { value: autocompleteText } = useAutocomplete()
  const navigation = useRokiiNavigation()
  const selectOnShow = useRokiiSettings((state) => state.selectOnShow)

  return (
    <ListLayout
      searchText={term}
      onSearchTextChange={updateTerm}
      autocompleteText={autocompleteText}
      canGoBack={navigation.stack.length > 1}
      onBack={navigation.stack.length > 1 ? navigation.pop : undefined}
      selectOnShow={selectOnShow.value}
    >
      <ResultsList items={results} />
    </ListLayout>
  )
}

const memoizedHome = memo(Home)

export { memoizedHome as Home }
