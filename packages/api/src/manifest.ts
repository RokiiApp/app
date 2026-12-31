/** The `rokii` field of the package.json of a plugin */
import packageJson from '@rokii/api/package.json' with { type: 'json' }
import type { IconPath } from './shared/types'

export type { IconPath }

/** Version of the plugin API described by this package */
export const API_VERSION: string = packageJson.version

export type Setting<T = unknown> = {
  id: string
  label: string
  description?: string
  defaultValue: T
  /** Turns a text setting into a select */
  options?: { value: string, label: string }[]
  /**
   * A text setting kept encrypted, such as a token. Only your worker receives its
   * value, which is `''` until the user saves one. It has no default.
   */
  secret?: boolean
}

/** An app declared in the manifest of a plugin */
export type PluginAppManifest = {
  /** Unique app ID within this plugin */
  id: string
  /**
   * Relative path to the built app module (e.g. "./dist/my-app.js").
   * The module default export must be the result of `defineApp()`.
   */
  path: string
  /** Display title for the launcher entry. Defaults to the id. */
  title?: string
  subtitle?: string
  keywords?: string[]
  autocomplete?: string
  /** Overrides the plugin icon for this app */
  icon?: IconPath
  /**
   * Set to false to leave the app out of the launcher. The plugin can still
   * open it, for example with an item displayed by its worker.
   * Defaults to true.
   */
  indexed?: boolean
}

export type PluginManifest = {
  minimumApiVersion: string
  /** Published plugins must include it in the `files` of their package.json */
  icon?: IconPath
  /**
   * Relative path to the built Bun worker module (e.g. "./dist/worker.js").
   * Optional for plugins that only provide apps.
   */
  worker?: string
  apps?: PluginAppManifest[]
  settings?: Record<string, Setting>
}
