import { build } from "vite"
import { loadRokiiConfig, mergeViteConfig } from '../config.js'

console.log('⌛ Creating bundle...')

const config = await loadRokiiConfig('build')

await build(mergeViteConfig({
  root: process.cwd(),
  build: {
    minify: "esbuild",
    lib: {
      entry: './src/index',
      formats: ['es'],
      fileName: "index"
    },
    target: "esnext",
    outDir: "dist",
    emptyOutDir: true
  }
}, config)).then(() => {
  console.log('✅ Build finished')
}).catch((err) => {
  console.error(err)
  process.exit(1)
})
