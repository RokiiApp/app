import { useEffect } from 'react'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { ExtensionLoadedEvent, ExtensionsRepoEventTypes, ExtensionRemovedEvent } from '@/extensions/repo/Events'
import { extensionsRepository } from '@/extensions/repo/ExtensionsRespository'
import { ExtensionContextProvider } from '@/services/plugins/ContextProvider'
import { useInputStore } from '@/stores/InputStore'
import { useHashLocation } from 'wouter/use-hash-location'
import { useRef } from 'react'

export const useAppLifecycle = () => {
  const term = useInputStore(state => state.term)
  const [location] = useHashLocation()

  const removeAllActions = useGlobalResultsStore(s => s.removeAllActions)
  const removeActionsFromExtension = useGlobalResultsStore(s => s.removeActionsFromExtension)
  
  const isHome = location === '/'
  const termRef = useRef(term)
  const isHomeRef = useRef(isHome)

  termRef.current = term
  isHomeRef.current = isHome

  const runExtension = (extensionName: string, termValue: string) => {
    const extension = extensionsRepository.get(extensionName)
    if (!extension) return

    const extensionContextProvider = new ExtensionContextProvider(extensionName, useGlobalResultsStore)
    const extensionContext = extensionContextProvider.get(termValue)

    try {
      extension.run(extensionContext)
    } catch (error) {
      console.error(`Error running plugin: ${extensionName}`, error)
    }
  }

  const onExtensionAdded = ({ detail }: ExtensionLoadedEvent) => {
    if (isHomeRef.current) {
      runExtension(detail.extension.name, termRef.current)
    }
  }

  const onExtensionRemoved = ({ detail }: ExtensionRemovedEvent) => {
    const { name } = detail

    removeActionsFromExtension(name)
  }

  useEffect(() => {
    removeAllActions()

    if (isHome) {
      for (const extensionName of Object.keys(extensionsRepository.getAll())) {
        runExtension(extensionName, term)
      }
    }

    return () => removeAllActions()
  }, [term, isHome])

  useEffect(() => {
    extensionsRepository.addEventListener(ExtensionsRepoEventTypes.LOADED, onExtensionAdded)
    extensionsRepository.addEventListener(ExtensionsRepoEventTypes.REMOVED, onExtensionRemoved)

    return () => {
      extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.LOADED, onExtensionAdded)
      extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.REMOVED, onExtensionRemoved)
    }
  }, [])
}
