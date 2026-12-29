#!/usr/bin/env node

const scripts = {
  build: async () => await import('./scripts/build.js'),
  start: async () => await import('./scripts/dev.js'), // both start and dev are the same
  dev: async () => await import('./scripts/dev.js'),
  clear: async () => await import('./scripts/clear.js')
} as const

function isValidScriptName(scriptName: string | undefined): scriptName is keyof typeof scripts {
  return typeof scriptName === 'string' && Object.hasOwn(scripts, scriptName)
}

const scriptName = process.argv[2]

if (!isValidScriptName(scriptName)) {
  console.error('Invalid-Command - Usage: rokii-build (build|clear|dev|start)')
  process.exit(1)
}

const script = scripts[scriptName]

script().catch((err) => {
  console.error(err)
  process.exit(1)
})
