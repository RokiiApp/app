import path from 'node:path'
import fs from 'node:fs'
import url from 'node:url'
import { build, type InlineConfig } from "vite"

import { loadRokiiConfig, mergeViteConfig } from '../config.js'
import { getAppDataPath } from '../platform.js'

const {
  default: pkgJson
} = await import(url.pathToFileURL('package.json').href, { with: { type: "json" } })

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

const appDataPath = getAppDataPath()
const symlinkPath = path.join(appDataPath, appName, 'plugins', ...pluginSegments)

function removeSymlink(): void {
  let stats: fs.Stats
  try {
    stats = fs.lstatSync(symlinkPath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
    throw error
  }

  if (!stats.isSymbolicLink()) {
    throw new Error(`Refusing to remove non-symlink plugin path: ${symlinkPath}`)
  }

  console.log('🚮 Removing symlink')
  fs.unlinkSync(symlinkPath)
}

function cleanupAndExit(exitCode: number): void {
  try {
    removeSymlink()
  } catch (error) {
    console.error(error)
  }
  process.exit(exitCode)
}

console.log('⌛ Starting plugin development mode...')
try {
  fs.lstatSync(symlinkPath)
  console.log('🔎 Symlink already exists')
  removeSymlink()
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}

console.log('✅ Create symlink')
fs.mkdirSync(path.dirname(symlinkPath), { recursive: true })
fs.symlinkSync(path.resolve(), symlinkPath, process.platform === 'win32' ? 'junction' : 'dir')

// Handle ctrl+c to remove symlink to plugin
process.on('exit', () => {
  try {
    removeSymlink()
  } catch (error) {
    console.error(error)
  }
})

process.on('SIGHUP', () => cleanupAndExit(0))
process.on('SIGINT', () => cleanupAndExit(0))
process.on('SIGTERM', () => cleanupAndExit(0))
process.on('SIGBREAK', () => cleanupAndExit(0))

console.log('✅ Starting bundler...')

let config: InlineConfig
try {
  config = await loadRokiiConfig('dev')
} catch (error) {
  try {
    removeSymlink()
  } catch (cleanupError) {
    console.error(cleanupError)
  }
  console.error(error)
  process.exit(1)
}

await build(mergeViteConfig({
  root: process.cwd(),
  build: {
    minify: false,
    lib: {
      entry: './src/index',
      formats: ['es'],
      fileName: "index"
    },
    target: "esnext",
    outDir: "dist",
    emptyOutDir: true,
    watch: {
      include: 'src/**'
    }
  }
}, config)).catch((e) => {
  try {
    removeSymlink()
  } catch (cleanupError) {
    console.error(cleanupError)
  }
  console.error(e)
  process.exit(1)
})
