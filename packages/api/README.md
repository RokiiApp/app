<p align="center">
    <img
        alt="Rokii logo"
        width="220"
        src="https://raw.githubusercontent.com/RokiiApp/developers/main/assets/icon.svg"
        />
</p>

<h1 align="center"><a href="https://api.rokii.dev/">@rokii/api</a></h1>
<h4 align="center">Utils and types for Rokii plugin developers</h4>

<p align="center">
    <a href="https://www.npmjs.com/package/@rokii/api">
        <img
            alt="NPM Version Icon"
            src="https://img.shields.io/npm/v/@rokii/api?color=blue&label=%40rokii%2Fapi&logo=npm&style=for-the-badge"
            />
    </a>
    <img
        alt="MIT License Icon"
        src="https://img.shields.io/npm/l/@rokii/api?color=blue&label=License&style=for-the-badge"
    />

> [!WARNING]
> This package is still in development, breaking changes
> may occur without major version bump.

A plugin has up to two parts, each with its own import:

| Import | Runs in | Use it for |
|---|---|---|
| `@rokii/api/worker` | a Bun worker | search results and background work |
| `@rokii/api/renderer` | the Rokii window | your plugin's screens (apps) |

There is no `@rokii/api` import.

## Worker

```ts
// src/worker.ts
import { definePlugin, toast } from '@rokii/api/worker'

const plugin = definePlugin({
  // Once, when the plugin is loaded. May run for as long as you need.
  start: async () => {
    await toast.show('Ready')
  },

  // On every change of the search term
  search: term => [{
    title: `Say ${term}`,
    onSelect: () => toast.show(term)
  }],

  // Callable from your apps
  methods: {
    getTodos: async () => ['write docs']
  }
})

export default plugin
```

Bun and Node APIs are also available.

### Items

`title` is the only required field. `onSelect` runs in the worker (add
`keepOpen` to keep Rokii open), and `app` opens one of your apps with `props`.
Items without either only show information.

To show results as they arrive:

```ts
search: async (term, results) => {
  await results.show({ id: 'status', title: 'Loading…' })
  const found = await find(term)
  await results.remove('status')
  return found
}
```

## App

```ts
// src/todos.ts
import { defineApp, getWorker } from '@rokii/api/renderer'
import type plugin from './worker'

export default defineApp((container, { term, props }) => {
  void getWorker<typeof plugin>().getTodos().then(todos => {
    container.textContent = todos.join(', ')
  })

  return () => { /* clean up */ }
})
```

Render with any UI library. Imported CSS is applied while the app is open.

### Calling an app from the worker

```ts
// in the app
export const methods = { confirm: (question: string) => window.confirm(question) }
expose(methods)

// in the worker
import type { methods } from './todos'
const ok = await getApp<typeof methods>().confirm('Delete?')
```

This fails if no app of your plugin is open.

## Capabilities

What Rokii can do for a plugin, grouped by domain. They work the same in workers
and apps.

| Import | Functions |
|---|---|
| `apps` | `open(appId, props)`, `close()` |
| `clipboard` | `writeText(text)` |
| `launcher` | `hide()`, `setSearchTerm(term)`, `focusSearchBar()`, `clearSearchBar()`, `refresh()` (runs `search` again) |
| `settings` | `get()` |
| `shell` | `run(command, { cwd, env, onStdout, onStderr })` |
| `system` | `openUrl(url)`, `revealPath(path)` |
| `toast` | `show(message or { message, title, type, duration })` |

```ts
import { shell, toast } from '@rokii/api/worker'

const { code, stdout } = await shell.run('git status', { onStdout: console.log })
await toast.show({ message: stdout, type: code === 0 ? 'success' : 'error' })
```

## Manifest

```json
{
  "name": "my-plugin",
  "type": "module",
  "rokii": {
    "minimumApiVersion": "0.9.0",
    "icon": "./assets/icon.png",
    "worker": "./dist/worker.js",
    "apps": [{ "id": "todos", "path": "./dist/todos.js", "title": "Todos" }],
    "settings": {}
  }
}
```

Icons are image files of the plugin (png, jpg, svg or ico), given as paths starting
with `./`. The plugin, each app and each item can have its own. Include them in the
`files` of your `package.json` when publishing.

Build with [`@rokii/build`](../build): each `./dist/<name>.js` is built from
`src/<name>.*`.

The types of the manifest, and the API version, are exported by `@rokii/api/manifest`.
