export type ToastOptions = {
  message: string
  title?: string
  type?: 'info' | 'success' | 'warning' | 'error'
  /** Milliseconds before it is dismissed */
  duration?: number
}

export type ToastInput = string | ToastOptions

/** Path of an image file of your plugin, such as "./assets/icon.png" (png, jpg, svg or ico) */
export type IconPath = `./${string}`

/** What an item shows, and when it is listed */
export type ItemDetails = {
  title: string
  /** Unique within your plugin. Defaults to the title. */
  id?: string
  subtitle?: string
  /** Defaults to the plugin icon */
  icon?: IconPath
  /** Extra words matched by the search bar */
  keywords?: string[]
  /** Text written in the search bar on Tab. Defaults to the title. */
  autocomplete?: string
  group?: string
  order?: number
  /** Listed even if the term does not match, for answers computed from it, such as a calculation */
  alwaysShow?: boolean
  /**
   * For items which take any term as input, such as running it as a command.
   * Listed below the matching results, whenever the term is not empty.
   */
  fallback?: boolean
}

/** What selecting an item does: open an app, or run a function. Never both. */
export type ItemAction =
  | {
    /** Open one of your apps */
    open: {
      app: string
      /** Given to the app */
      props?: Record<string, unknown>
    }
    onSelect?: never
    keepOpen?: never
  }
  | {
    open?: never
    /** Runs in the worker when the item is selected. Rokii hides afterwards. */
    onSelect?: () => void | Promise<void>
    /** Keep Rokii open after `onSelect` */
    keepOpen?: boolean
  }

/** One row of the launcher results. Without an action, it only shows information. */
export type Item = ItemDetails & ItemAction

/** The items of the current search */
export type SearchResults = {
  /** Add items. An item with an id already shown replaces it. */
  show: (items: Item | Item[]) => Promise<void>
  remove: (id: string) => Promise<void>
}

export type Methods = Record<string, (...args: any[]) => unknown>

export type PluginDefinition<M extends Methods = Methods> = {
  /**
   * Called when the plugin is loaded, and again in a new worker when its
   * settings change. Rokii does not wait for it, so it can run for as long as needed.
   */
  start?: () => void | Promise<void>
  /**
   * Called on every change of the search term. Return the items to show, or use
   * `results` to show them as they arrive.
   *
   * Rokii lists those matching the term by their title, their keywords or the
   * name of your plugin. A keyword also matches when followed by arguments.
   * See `alwaysShow` and `fallback` for the other items.
   */
  search?: (term: string, results: SearchResults) => Item[] | void | Promise<Item[] | void>
  /** Functions your apps can call with `getWorker()` */
  methods?: M
}

export type AppContext<P = Record<string, unknown>> = {
  /** Search term when the app was opened */
  term: string
  /** Props given to `apps.open` or by the item which opened the app */
  props: P
}

/** Renders an app into `container`. Return a function to clean up. */
export type AppRender<P = Record<string, unknown>> = (
  container: HTMLElement,
  context: AppContext<P>
) => void | (() => void)

/** The other side of a worker or app, with every function made asynchronous */
export type Remote<M> = {
  [K in keyof M]: M[K] extends (...args: infer A) => infer R
    ? (...args: A) => Promise<Awaited<R>>
    : never
}

export type CommandSpawnOptions = {
  cwd?: string
  env?: Record<string, string>
}

export type CommandOptions = CommandSpawnOptions & {
  onStdout?: (data: string) => void
  onStderr?: (data: string) => void
}

export type CommandOutput = { stream: 'stdout' | 'stderr', data: string }

export type CommandResult = {
  code: number | null
  signal: number | null
  stdout: string
  stderr: string
}

/** What a transcription reports while it runs */
export type TranscriptionEvent =
  /** The speech model of the language is downloading, `progress` from 0 to 1 */
  | { type: 'downloading', progress: number }
  /** The microphone is recording */
  | { type: 'listening' }
  /** `text` is everything heard so far, and `committed` the part which will not change */
  | { type: 'text', text: string, committed: string }

export type TranscriptionOptions = {
  /** Spoken language, such as "es" or "es-ES". Defaults to the locale of the user, then to English */
  language?: string
  /** Called as words are heard, with everything said so far */
  onText?: (text: string, committed: string) => void
  onEvent?: (event: TranscriptionEvent) => void
}
