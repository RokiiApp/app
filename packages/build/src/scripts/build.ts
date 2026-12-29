import fs from 'node:fs'
import url from 'node:url'
import { build } from 'vite'
import { createEntryConfig, loadRokiiConfig, mergeViteConfig } from '../config.js'
import { getPluginEntries, type PluginEntry } from '../entries.js'

const {
  default: pkgJson
} = await import(url.pathToFileURL('package.json').href, { with: { type: 'json' } })

const entries = getPluginEntries(pkgJson.rokii)

console.log('⌛ Creating bundle...')

const config = await loadRokiiConfig('build')

// One self-contained bundle per entry
const buildEntry = async (entry: PluginEntry) => {
  console.log(`  → Building ${entry.kind} (${entry.source} → dist/${entry.fileName}.js)`)
  await build(mergeViteConfig(createEntryConfig(entry, { minify: true }), config))
}

try {
  fs.rmSync('dist', { recursive: true, force: true })
  for (const entry of entries) {
    await buildEntry(entry)
  }
  console.log('✅ Build finished')
} catch (err) {
  console.error(err)
  process.exit(1)
}
