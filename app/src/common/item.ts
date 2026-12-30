import type { ItemAction, ItemDetails } from '@rokii/api/worker'
import type { SyntheticEvent } from 'react'

/**
 * A row of the launcher, as provided by Rokii itself or by a plugin.
 * Same as the items of plugins, except that functions run in the webview.
 */
export type Item = Omit<ItemDetails, 'icon'> & {
  /** App of the plugin to open on selection */
  open?: Extract<ItemAction, { open: object }>['open']
  /** URL of an image. Plugins declare a path, which Rokii turns into one. */
  icon?: string
  /** Page of Rokii to open on selection */
  page?: '/settings' | '/extensions'
  /** Called on selection. Rokii hides afterwards, unless the event is prevented */
  run?: (event: Event | SyntheticEvent) => void
}
