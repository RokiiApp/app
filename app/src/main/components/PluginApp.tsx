import { useEffect, useRef, useState } from 'react'
import { pluginRepository } from '@/services/plugins/repository'
import type { OpenApp } from '@/stores/NavigationStore'

/** Renders an app of a plugin */
export const PluginApp = ({ pluginName, appId, previousTerm, props }: OpenApp) => {
  const containerRef = useRef<HTMLDivElement>(null)
  /** Changes every time the plugin is reloaded, to render the app again */
  const [revision, setRevision] = useState(0)

  useEffect(() => pluginRepository.subscribe((change, name) => {
    if (change === 'loaded' && name === pluginName) setRevision(current => current + 1)
  }), [pluginName])

  useEffect(() => {
    let cancelled = false
    let cleanup: (() => void) | undefined

    const load = async () => {
      const render = await pluginRepository.get(pluginName)?.getApp(appId)
      if (cancelled || !containerRef.current) return
      cleanup = render?.(containerRef.current, { term: previousTerm, props: { ...props } })
    }

    void load().catch(error => {
      console.error(`Failed to load app: ${pluginName}/${appId}`, error)
    })

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [pluginName, appId, previousTerm, props, revision])

  return <div key={revision} ref={containerRef} className="h-full" />
}
