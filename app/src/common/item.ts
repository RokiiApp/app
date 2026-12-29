import type { Item as PluginItem } from '@rokii/api/worker'
import type { SyntheticEvent } from 'react'

/**
 * A row of the launcher, as provided by Rokii itself or by a plugin.
 * Same as the items of plugins, except for what happens on selection.
 */
export type Item = Omit<PluginItem, 'onSelect' | 'keepOpen' | 'icon'> & {
  /** URL of an image. Plugins declare a path, which Rokii turns into one. */
  icon?: string
  /** Page of Rokii to open on selection */
  page?: '/settings' | '/extensions'
  /** Skips the term filter */
  alwaysShow?: boolean
  /** Called on selection. Rokii hides afterwards, unless the event is prevented */
  run?: (event: Event | SyntheticEvent) => void
}
