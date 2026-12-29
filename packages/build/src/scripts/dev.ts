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

const pluginSegments = pluginName.split('/')
if (
  pluginSegments.length < 1 ||
  pluginSegments.length > 2 ||
  pluginSegments.some((segment) => segment.length === 0)
) {
  throw new Error(`Invalid npm package name: ${pluginName}`)
}

const extensionName = pluginSegments.length === 2
  ? pluginSegments[1]
  : pluginName

const entries = getPluginEntries(pkgJson.rokii)

const appDataPath = getAppDataPath()
const pluginsPath = path.join(appDataPath, appName, 'plugins')
const pluginPath = path.join(pluginsPath, extensionName)
const packageJsonPath = path.join(pluginsPath, 'package.json')
const sourcePath = path.resolve()

function updatePackageJson(): void {
  let packageJson: {
    name: string
    dependencies: Record<string, string>
  } = {
    name: 'rokii-plugins',
    dependencies: {}
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
      name?: string
      dependencies?: Record<string, string>
    }
    packageJson = {
      name: parsed.name ?? 'rokii-plugins',
      dependencies: parsed.dependencies ?? {}
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  packageJson.dependencies[pluginName] = `file:./${extensionName}`
  fs.mkdirSync(pluginsPath, { recursive: true })
  fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2))
}

function copyPlugin(): void {
  fs.mkdirSync(pluginPath, { recursive: true })
  fs.cpSync(sourcePath, pluginPath, {
    recursive: true,
    force: true,
    filter: (source) => {
      const relative = path.relative(sourcePath, source)
      return relative !== 'node_modules' &&
        !relative.startsWith(`node_modules${path.sep}`) &&
        relative !== 'dist' &&
        !relative.startsWith(`dist${path.sep}`)
    }
  })
  const distSource = path.join(sourcePath, 'dist')
  if (fs.existsSync(distSource)) {
    fs.cpSync(distSource, path.join(pluginPath, 'dist'), { recursive: true, force: true })
  }
}

function cleanupAndExit(exitCode: number): void {
  process.exit(exitCode)
}

console.log('⌛ Starting plugin development mode...')
console.log('✅ Copy plugin to appdata')
copyPlugin()
updatePackageJson()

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
  if (file && /^(node_modules|\.git|\.turbo)([\\/]|$)/.test(file)) return
  scheduleCopy()
})

// Keep the appdata copy while the development process exits.
process.on('SIGHUP', () => cleanupAndExit(0))
process.on('SIGINT', () => cleanupAndExit(0))
process.on('SIGTERM', () => cleanupAndExit(0))
process.on('SIGBREAK', () => cleanupAndExit(0))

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
