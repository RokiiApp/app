import { memo, Suspense } from 'react'

import { useGlobalSettings } from '@/main/hooks/useGlobalSettings'
import { useWindowListeners } from './hooks/useWindowListeners'
import { useRokiiNavigation } from './context/NavigationContext'

const NavigationRenderer = () => {
    const navigation = useRokiiNavigation()
    return navigation.stack.at(-1) ?? null
}

/**
 * The Rokii app entry point
 */
const Rokii = () => {
    useGlobalSettings()
    useWindowListeners()

    return (
        <Suspense fallback={null}>
            <NavigationRenderer />
        </Suspense>
    )
}

const memoizedRokii = memo(Rokii)

export { memoizedRokii as Rokii }
