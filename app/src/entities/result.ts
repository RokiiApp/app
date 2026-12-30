import { clearSearchBar } from '@rokii/ui'
import { getCurrentWindow } from '@tauri-apps/api/window'
import type { SyntheticEvent } from 'react'
import { navigate } from 'wouter/use-hash-location'
import type { Item } from '@/common/item'
import defaultIcon from '@/extensions/core/icon.png'
import { useNavigationStore } from '@/stores/NavigationStore'

/** An item listed in the launcher */
export type Result = Item & {
  /** Unique among all results: `${extension}-${itemId}` */
  id: string
  /** Name of the plugin, or core source, which provided it */
  extension: string
  subtitle: string
  icon: string
  autocomplete: string
  order: number
}

export const toResult = (item: Item, extension: string, extensionIcon?: string): Result => ({
  ...item,
  id: `${extension}-${item.id || item.title}`,
  extension,
  subtitle: item.subtitle || '',
  icon: item.icon || extensionIcon || defaultIcon,
  autocomplete: item.autocomplete || item.title,
  order: item.order ?? Infinity
})

export const selectResult = async (result: Result, event: Event | SyntheticEvent, term: string) => {
  if (result.open) {
    useNavigationStore.getState().open({
      extensionName: result.extension,
      appId: result.open.app,
      props: result.open.props,
      previousTerm: term
    })
    return
  }

  if (result.page) return navigate(result.page)

  // Items without an action only display information
  if (!result.run) return

  result.run(event)
  if (event.defaultPrevented) return

  clearSearchBar()
  await getCurrentWindow().hide()
}
