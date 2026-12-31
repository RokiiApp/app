import { useEffect, useState } from 'react'
import { getPlugins, type PluginInfo } from '@/services/plugins/catalog'
import { PLUGINS_CHANGED_EVENT } from '@/services/plugins/store'
import { pluginRepository } from '@/services/plugins/repository'

export const usePlugins = () => {
  const [plugins, setPlugins] = useState<PluginInfo[]>([])

  useEffect(() => {
    const refresh = () => void getPlugins().then(setPlugins)

    refresh()
    const unsubscribe = pluginRepository.subscribe(refresh)
    window.addEventListener(PLUGINS_CHANGED_EVENT, refresh)

    return () => {
      unsubscribe()
      window.removeEventListener(PLUGINS_CHANGED_EVENT, refresh)
    }
  }, [])

  return plugins
}
