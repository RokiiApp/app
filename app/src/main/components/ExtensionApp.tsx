import { memo } from 'react'
import { useApp } from '../hooks/useApp'

type ExtensionAppProps = {
  extensionName: string
  appId: string
  previousTerm: string
}

const ExtensionApp = ({ extensionName, appId, previousTerm }: ExtensionAppProps) => {
  const { context, extensionApp } = useApp(previousTerm, extensionName, appId)

  if (extensionApp) {
    return extensionApp.render(context, { previousTerm })
  }

  return null
}

const memoizedExtensionApp = memo(ExtensionApp)

export { memoizedExtensionApp as ExtensionApp }
