import { memo } from 'react'
import { ResultsList } from '../components/ResultsList'
import { useRunApp } from '../hooks/useRunApp'
import { useInputStore } from '@/stores/InputStore'
import { InputBox } from '@/main/components/InputBox'
import { RokiiLayout } from '../components/RokiiLayout'
import { groupByCustomGroup } from '../utils/groupBy'

type ExtensionAppProps = {
  extensionName: string
  appId: string
  keepTerm: boolean
}

const ExtensionApp = ({ extensionName, appId, keepTerm }: ExtensionAppProps) => {
  const term = useInputStore((state) => state.term)

  const { results } = useRunApp(term, extensionName, appId)

  return <RokiiLayout
    TopBar={<InputBox keepTerm={keepTerm} />}
    ContentContainer={<ResultsList items={results} groupBy={groupByCustomGroup} />}
  />
}

const memoizedExtensionApp = memo(ExtensionApp)

export { memoizedExtensionApp as ExtensionApp }
