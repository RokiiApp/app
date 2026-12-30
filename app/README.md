> [!IMPORTANT]
> This page is oriented to **developers**. If you are a user, you might want
> to check the [official website](https://rokii.dev) or the main [README](../README.md).

# Rokii documentation 🔍

> [!NOTE]
> If you are willing to create an extension,
> you should read the [extensions documentation](https://github.com/rokiiapp/developers).

## Running the app locally

Rokii only supports Linux x86_64.

### Prerequisites

- The [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/),
  which include Rust and the system libraries.
- [Node.js](https://nodejs.org) 24 or newer and [pnpm](https://pnpm.io).

Once you meet the requirements, you can clone the repository with:

```bash
gh repo clone rokiiapp/app
```

Open the repo in your terminal and then install the dependencies with:

```bash
pnpm i
```

### Running the app

Build the packages which the app uses, then run it:

```bash
pnpm turbo package:build
cd app
pnpm app:dev
```

The first run downloads the Bun binary bundled with the app.

## 🚀 Development

For how the app works, including the plugin runtime, read the
[architecture overview](docs/ARCHITECTURE.md).

### Project structure

This repository is a monorepo, which means that it contains multiple packages.
The Rokii app is located in the `app` directory, and the rest of the packages are
located in the `packages` directory.

#### `app`

This directory contains the main Rokii app. The app is built using [Tauri v2](https://tauri.app),
which is a framework for building desktop apps with web technologies.
The frontend is built using [react](https://reactjs.org), and the backend is built
using [rust](https://www.rust-lang.org).

Following the Tauri conventions, the code is split into two directories:

- `src`: directory containing the frontend code. (Typescript + React)
- `src-tauri`: directory containing the backend code. (Rust)

#### `packages`

This directory contains the rest of the packages, which are:

- `@rokii/api`: Types and utilities for the Rokii API (the one exposed to extensions)
- `@rokii/build`: The `rokii-build` command, which builds extensions.
- `@rokii/ui`: Shared components and styles used in the app.
- `@rokii/utils`: This package contains the shared utilities used in the app.

#### `plugins`

Extensions developed in this repository.

## ⚖️ License

MIT © 2024 David Jiménez
