import { resolve } from 'path'
import { defineConfig } from 'vite'

import packageJson from './package.json' with { type: 'json' }

const externalDeps = Object.keys(packageJson.dependencies)

export default defineConfig({
  build: {
    lib: {
      // Could also be a dictionary or array of multiple entry points
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      fileName: 'index',
      formats: ['es'],
    },
    rolldownOptions: {
      // make sure to externalize deps that shouldn't be bundled
      // into your library
      external: [
        ...externalDeps,
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client'
      ]
    },
  },
})
