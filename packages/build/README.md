<p align="center">
    <img
        alt="Rokii logo"
        width="220"
        src="https://raw.githubusercontent.com/RokiiApp/developers/main/assets/icon.svg"
    />
</p>

<h1 align="center">@rokii/build</h1>
<h4 align="center">Build utilities for Rokii plugins and packages</h4>

Build system for Rokii plugins and packages that uses Vite:

- 💫 Bundle your code and make it ready for production
- 🛟 TypeScript support
- CSS modules support
- Configure your build environment using a `rokii.build.js` file
- 🚄 Fast build time

## Available commands

- `rokii-build clear` - Clear the build directory
- `rokii-build build` - Package your code for production
- `rokii-build dev` - Makes your plugin available in Rokii as a debuging plugin.
- `rokii-build start`- The same as `rokii-build dev`.

## Requirements

- Node.js 24 or newer

## Configuration

`rokii.build.js` may export a Vite `InlineConfig` as a named `config` export or a
default export:

```js
export const config = {
  build: {
    sourcemap: true
  },
  define: {
    __FEATURE__: JSON.stringify(true)
  }
}
```

The export may also be a function that receives Vite's `{ command, mode }`
environment:

```js
export default ({ mode }) => ({
  build: {
    sourcemap: mode === 'development'
  }
})
```

The CLI supplies the plugin entry, output directory, library format, target,
and minifier defaults. Configuration values override those defaults.
