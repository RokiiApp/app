import { App, ExtensionContext } from "@rokii/api"
import { useEffect, useState } from "react"
import { extensionsRepository } from "@/extensions/repo/ExtensionsRespository"
import { ExtensionsRepoEventTypes } from "@/extensions/repo/Events"
import { CHANNELS } from "@/common/constants/events"

type PendingAppContext = {
    pendingContext: true
    appOwnContext: undefined
}

type ResolvedAppContext<T> = {
    pendingContext: false
    appOwnContext: T | undefined
}

type AppContextState<T> = PendingAppContext | ResolvedAppContext<T>

export const useOnAppRun = <T>(
    app: App<T>,
    globalContext: ExtensionContext
): AppContextState<T> => {
    const [contextState, setContextState] = useState<AppContextState<T>>({
        pendingContext: true,
        appOwnContext: undefined
    })

    useEffect(() => {
        setContextState({
            pendingContext: true,
            appOwnContext: undefined
        })

        const refreshAppContext = () => {
            if (app.onAppStart) {
                app.onAppStart(globalContext).then(appOwnContext => {
                    setContextState({
                        pendingContext: false,
                        appOwnContext
                    })
                })
            } else {
                setContextState({
                    pendingContext: false,
                    appOwnContext: undefined
                })
            }
        }

        refreshAppContext()

        const isExtensionsManager = app.id === "ExtensionsManager"

        if (isExtensionsManager) {
            extensionsRepository.addEventListener(ExtensionsRepoEventTypes.LOADED, refreshAppContext)
            extensionsRepository.addEventListener(ExtensionsRepoEventTypes.REMOVED, refreshAppContext)
            window.addEventListener(CHANNELS.ExtensionsChanged, refreshAppContext)
        }

        return () => {
            if (isExtensionsManager) {
                extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.LOADED, refreshAppContext)
                extensionsRepository.removeEventListener(ExtensionsRepoEventTypes.REMOVED, refreshAppContext)
                window.removeEventListener(CHANNELS.ExtensionsChanged, refreshAppContext)
            }
        }
    }, [app, globalContext])

    return contextState
}
