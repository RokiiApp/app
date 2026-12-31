import path from 'node:path'
import fs from 'node:fs'
import url from 'node:url'
import { build, type InlineConfig } from 'vite'

import { createEntryConfig, loadRokiiConfig, mergeViteConfig } from '../config.js'
import { getAppDataPath } from '../platform.js'
import { getPluginEntries, type PluginEntry } from '../entries.js'

const {
  default: pkgJson
} = await import(url.pathToFileURL('package.json').href, { with: { type: 'json' } })

const appName = 'app.rokii.dev'

const pluginName = pkgJson.name
if (typeof pluginName !== 'string') {
  throw new Error('package.json must contain a string "name"')
}

// The name after our scope is the id of the plugin, which Rokii requires
const extensionName = /^@rokii-plugins\/([a-z0-9][a-z0-9._-]*)$/.exec(pluginName)?.[1]
if (!extensionName) {
  throw new Error(`The package name must be @rokii-plugins/<id>, not "${pluginName}"`)
}

const entries = getPluginEntries(pkgJson.rokii)

const appDataPath = getAppDataPath()
const pluginsPath = path.join(appDataPath, appName, 'plugins')
const pluginPath = path.join(pluginsPath, extensionName)
const sourcePath = path.resolve()

function copyPlugin(): void {
  fs.mkdirSync(pluginPath, { recursive: true })
  fs.cpSync(sourcePath, pluginPath, {
    recursive: true,
    force: true,
    filter: (source) => {
      const relative = path.relative(sourcePath, source)
      return relative !== 'package.json' &&
        relative !== 'node_modules' &&
        !relative.startsWith('node_modules/') &&
        relative !== 'dist' &&
        !relative.startsWith('dist/')
    }
  })
  writeManifest()
  const distSource = path.join(sourcePath, 'dist')
  if (fs.existsSync(distSource)) {
    fs.cpSync(distSource, path.join(pluginPath, 'dist'), { recursive: true, force: true })
  }
}

/** Rokii treats a private plugin as being developed, so it never updates over it */
function writeManifest(): void {
  const manifest = JSON.parse(fs.readFileSync(path.join(sourcePath, 'package.json'), 'utf8'))
  fs.writeFileSync(path.join(pluginPath, 'package.json'), JSON.stringify({ ...manifest, private: true }, null, 2))
}

function cleanupAndExit(exitCode: number): void {
  process.exit(exitCode)
}

console.log('⌛ Starting plugin development mode...')
console.log('✅ Copy plugin to appdata')
copyPlugin()

let copyTimer: NodeJS.Timeout | undefined
const scheduleCopy = () => {
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    try {
      copyPlugin()
    } catch (error) {
      console.error(error)
    }
  }, 100)
}
fs.watch(sourcePath, { recursive: true }, (_event, file) => {
  // These are never copied
  if (file && /^(node_modules|\.git|\.turbo)(\/|$)/.test(file)) return
  scheduleCopy()
})

// Keep the appdata copy while the development process exits.
process.on('SIGHUP', () => cleanupAndExit(0))
process.on('SIGINT', () => cleanupAndExit(0))
process.on('SIGTERM', () => cleanupAndExit(0))

console.log('✅ Starting bundler...')

let config: InlineConfig
try {
  config = await loadRokiiConfig('dev')
} catch (error) {
  console.error(error)
  process.exit(1)
}

const watchEntry = async (entry: PluginEntry) => {
  console.log(`  → Watching ${entry.kind} (${entry.source} → dist/${entry.fileName}.js)`)
  await build(mergeViteConfig(createEntryConfig(entry, { minify: false, watch: true }), config))
}

try {
  fs.rmSync('dist', { recursive: true, force: true })
  await Promise.all(entries.map(watchEntry))
} catch (e) {
  console.error(e)
  process.exit(1)
}
