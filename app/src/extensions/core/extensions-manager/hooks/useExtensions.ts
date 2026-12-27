import { useEffect, useState } from 'react'
import { extensionsRepository } from '@/extensions/repo/ExtensionsRespository'
import { ExtensionsRepoEventTypes } from '@/extensions/repo/Events'
import { CHANNELS } from '@/common/constants/events'
import { ExtensionInfo } from '../types'

type GetExtensions = () => Promise<ExtensionInfo[]>

export const useExtensions = (getExtensions: GetExtensions) => {
    const [extensions, setExtensions] = useState<ExtensionInfo[]>([])

    useEffect(() => {
        const refresh = () => {
            void getExtensions().then(setExtensions)
        }

        refresh()
        extensionsRepository.addEventListener(ExtensionsRepoEventTypes.LOADED, refresh)
        extensionsRepository.addEventListener(ExtensionsRepoEventTypes.REMOVED, refresh)
        window.addEventListener(CHANNELS.ExtensionsChanged, refresh)

        return () => {
            extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.LOADED, refresh)
            extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.REMOVED, refresh)
            window.removeEventListener(CHANNELS.ExtensionsChanged, refresh)
        }
    }, [getExtensions])

    return extensions
}
