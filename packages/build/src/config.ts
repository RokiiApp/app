import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'
import type { InlineConfig } from 'vite'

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

export function mergeViteConfig(defaults: InlineConfig, config: InlineConfig): InlineConfig {
  const defaultBuild = defaults.build ?? {}
  const defaultLib = defaultBuild.lib
  const configBuild = config.build ?? {}
  const configLib = configBuild.lib
  
  const lib = configLib === false
    ? false
    : {
      ...(typeof defaultLib === 'object' && defaultLib !== null ? defaultLib : {}),
      ...(typeof configLib === 'object' && configLib !== null ? configLib : {})
    }

  return {
    ...config,
    root: config.root ?? defaults.root,
    build: {
      ...defaultBuild,
      ...configBuild,
      lib
    }
  }
}
