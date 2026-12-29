import fs from 'node:fs'
import path from 'node:path'

export type PluginEntry = {
  kind: 'worker' | 'app'
  /** Source file, relative to the plugin root */
  source: string
  /** Output file name in dist, without extension */
  fileName: string
}

type Manifest = {
  worker?: string
  apps?: { id: string; path?: string }[]
}

const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mts', '.mjs']

const toEntry = (kind: PluginEntry['kind'], outputPath: string | undefined): PluginEntry => {
  // Outputs must stay inside dist, which is deleted before building
  const fileName = outputPath?.match(/^(?:\.\/)?dist\/([\w-]+)\.js$/)?.[1]
  if (!fileName) {
    throw new Error(`Invalid ${kind} output path "${outputPath}". Expected "./dist/<name>.js"`)
  }

  const extension = EXTENSIONS.find(ext => fs.existsSync(path.resolve('src', `${fileName}${ext}`)))
  if (!extension) {
    throw new Error(`Missing source file src/${fileName}.* for ${outputPath}`)
  }

  return { kind, source: `./src/${fileName}${extension}`, fileName }
}

/** Entry points declared in the `rokii` manifest of the plugin package.json */
export function getPluginEntries(manifest: Manifest = {}): PluginEntry[] {
  const entries = (manifest.apps ?? []).map(app => toEntry('app', app.path))
  if (manifest.worker) entries.unshift(toEntry('worker', manifest.worker))

  if (entries.length === 0) {
    throw new Error('No plugin entry points found. Declare "rokii.worker" and/or "rokii.apps" in package.json.')
  }

  return entries
}
