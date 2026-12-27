import { memo } from 'react'
import { useApp } from '../hooks/useApp'
import { useInputStore } from '@/stores/InputStore'

type ExtensionAppProps = {
  extensionName: string
  appId: string
  previousTerm: string
}

const ExtensionApp = ({ extensionName, appId, previousTerm }: ExtensionAppProps) => {
  const term = useInputStore((state) => state.term)
  const { context, extensionApp } = useApp(term, extensionName, appId)

  if (extensionApp) {
    return extensionApp.render(context, { previousTerm })
  }

  return null
}

const memoizedExtensionApp = memo(ExtensionApp)

export { memoizedExtensionApp as ExtensionApp }
