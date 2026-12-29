import fs from 'node:fs'
import { isBuiltin } from 'node:module'
import path from 'node:path'
import url from 'node:url'
import type { InlineConfig } from 'vite'
import type { PluginEntry } from './entries.js'

type ConfigEnv = {
  command: 'build' | 'serve'
  mode: string
}

type RokiiConfig =
  | InlineConfig
  | ((env: ConfigEnv) => InlineConfig | Promise<InlineConfig>)

export async function loadRokiiConfig(command: 'build' | 'dev'): Promise<InlineConfig> {
  const configPath = path.resolve('rokii.build.js')
  if (!fs.existsSync(configPath)) return {}

  const module = await import(url.pathToFileURL(configPath).href)
  const exportedConfig = (module.config ?? module.default) as RokiiConfig | undefined
  if (exportedConfig === undefined) {
    throw new Error(`rokii.build.js must export a named "config" or default export`)
  }

  const config = typeof exportedConfig === 'function'
    ? await exportedConfig({
      command: 'build',
      mode: command === 'dev' ? 'development' : 'production'
    })
    : exportedConfig

  return config
}

/**
 * Vite defaults for one plugin entry. Every entry becomes a single file: Rokii
 * loads app bundles from a blob URL, where relative imports cannot resolve.
 */
export function createEntryConfig(
  { kind, source, fileName }: PluginEntry,
  { minify, watch }: { minify: boolean, watch?: boolean }
): InlineConfig {
  const isWorker = kind === 'worker'

  return {
    root: process.cwd(),
    define: isWorker
      ? undefined
      : { 'process.env.NODE_ENV': JSON.stringify('production') },
    // Workers run in Bun: keep Node APIs and bundle every other dependency
    ssr: isWorker ? { target: 'node', noExternal: true } : undefined,
    build: {
      ssr: isWorker,
      minify,
      lib: {
        entry: source,
        formats: ['es'],
        fileName: () => `${fileName}.js`,
        cssFileName: fileName
      },
      rolldownOptions: {
        external: isWorker
          ? (id: string) => isBuiltin(id) || id === 'bun' || id.startsWith('bun:')
          : undefined,
        output: { codeSplitting: false }
      },
      target: 'esnext',
      outDir: 'dist',
      emptyOutDir: false,
      watch: watch ? { include: 'src/**' } : undefined
    }
  }
}

export function mergeViteConfig(defaults: InlineConfig, config: InlineConfig): InlineConfig {
  const defaultBuild = defaults.build ?? {}
  const defaultLib = defaultBuild.lib
  // `rollupOptions` is deprecated, but existing plugin configs may still set it
  const { rollupOptions, ...configBuild } = config.build ?? {}
  const defaultOptions = defaultBuild.rolldownOptions
  const configOptions = configBuild.rolldownOptions ?? rollupOptions
  const configLib = configBuild.lib
  const defaultExternal = defaultOptions?.external
  const configExternal = configOptions?.external
  const mergeExternal = (id: string, importer?: string, isResolved?: boolean) =>
    externalMatches(defaultExternal, id, importer, isResolved) ||
    externalMatches(configExternal, id, importer, isResolved)
  
  const lib = configLib === false
    ? false
    : {
      ...(typeof defaultLib === 'object' && defaultLib !== null ? defaultLib : {}),
      ...(typeof configLib === 'object' && configLib !== null ? configLib : {})
    }

  return {
    ...config,
    root: config.root ?? defaults.root,
    define: { ...defaults.define, ...config.define },
    ssr: { ...defaults.ssr, ...config.ssr },
    build: {
      ...defaultBuild,
      ...configBuild,
      rolldownOptions: {
        ...defaultOptions,
        ...configOptions,
        external: mergeExternal,
        output: Array.isArray(configOptions?.output)
          ? configOptions.output
          : { ...defaultOptions?.output, ...configOptions?.output }
      },
      lib
    }
  }
}

function externalMatches(
  external: unknown,
  id: string,
  importer?: string,
  isResolved?: boolean
): boolean {
  if (external === undefined) return false
  if (typeof external === 'string') return external === id
  if (external instanceof RegExp) return external.test(id)
  if (Array.isArray(external)) {
    return external.some(item => externalMatches(item, id, importer, isResolved))
  }
  if (typeof external === 'function') {
    return Boolean(external(id, importer, isResolved))
  }
  return false
}
