import type { Result } from '@/entities/result/Result'
import { memo } from 'react'
import { ListItem, ResultsList as UIResultsList } from '@rokii/ui'

import { send } from '@/common/ipc'
import { CHANNELS } from '@/common/constants/events'
import { useAutocomplete } from '@/main/hooks/useAutocomplete'
import { useTermFilter } from '@/main/hooks/useTermFilter'
import { useNavigation } from '@rokii/api'
import { AppResult } from '@/entities/result/AppResult'
import { useInputStore } from '@/stores/InputStore'

const ResultsList = ({
  items,
  getItemGroup
}: {
  items: Result[]
  getItemGroup?: (item: Result) => string | undefined
}) => {
  const results = useTermFilter(items)
  const clearTerm = useInputStore(s => s.clearTerm)
  const term = useInputStore(s => s.term) 

  const navigation = useNavigation()
  const { requestAutocomplete } = useAutocomplete()
  return (
    <UIResultsList
      items={results}
      getItemKey={(result) => result.id}
      getItemGroup={getItemGroup}
      onAutocomplete={(result) => send(CHANNELS.ShowTerm, result.autocomplete)}
      onSelectionChange={(result) => {
        if (result) requestAutocomplete(result.autocomplete)
      }}

      onSelect={(result, _index, event) => {
        if (result instanceof AppResult) {
          clearTerm()
        }

        result.onSelect(event, term, navigation)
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
  )
}

const memoizedResultsList = memo(ResultsList)

export { memoizedResultsList as ResultsList }
