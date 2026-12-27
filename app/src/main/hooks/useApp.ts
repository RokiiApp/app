import { extensionsRepository } from '@/extensions/repo/ExtensionsRespository'
import { ExtensionContextProvider } from '@/services/plugins/ContextProvider'
import { useMemo } from 'react'
import { useNavigation } from '@rokii/api'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'

export const useApp = (input: string, extensionName: string, appId: string) => {
  const extension = useMemo(() => extensionsRepository.get(extensionName), [extensionName])
  const extensionApp = useMemo(() => extension?.getApp(appId), [extension, appId])
  const navigation = useNavigation()

  const context = useMemo(() => 
    new ExtensionContextProvider(extensionName, useGlobalResultsStore, navigation).get(input)
  , [input, extensionName, navigation])

  return { context, extensionApp }
}
