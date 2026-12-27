import { extensionsRepository } from '@/extensions/repo/ExtensionsRespository'
import { ExtensionContextProvider } from '@/services/plugins/ContextProvider'
import { useAppResultsStore } from '@/stores/AppResultsStore'
import { useEffect, useMemo } from 'react'
import { useOnAppRun } from './useOnAppRun'
import { useNavigation } from '@rokii/api'

export const useRunApp = (input: string, extensionName: string, appId: string) => {
  const results = useAppResultsStore((s) => s.actions)
  const removeAllResults = useAppResultsStore((s) => s.removeAllActions)

  const extension = useMemo(() => extensionsRepository.get(extensionName), [extensionName])

  if (!extension || !appId) {
    return { results: [] }
  }

  const extensionApp = useMemo(() => extension.getApp(appId), [appId])
  
  if (!extensionApp) {
    return { results: [] }
  }

  const navigation = useNavigation()

  const context = useMemo(() => 
    new ExtensionContextProvider(extensionName, useAppResultsStore, navigation).get(input)
  , [input])

  const { pendingContext, appOwnContext } = useOnAppRun(extensionApp, context)

  useEffect(() => {
    if (pendingContext) return

    removeAllResults()

    extensionApp.run(context, appOwnContext)

    return () => {
      removeAllResults()
    }
  }, [input, pendingContext, appOwnContext])

  return { results }
}
