import { useInputStore } from '@/stores/InputStore'
import { useNavigationStore } from '@/stores/NavigationStore'
import type { DomainHandlers } from './types'

export const appsHandlers: DomainHandlers<'apps'> = {
  'apps.open': async ([appId, props], { pluginName }) => {
    const previousTerm = useInputStore.getState().term
    useNavigationStore.getState().open({ extensionName: pluginName, appId, props, previousTerm })
  },
  'apps.close': async () => useNavigationStore.getState().back()
}
