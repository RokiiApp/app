# @rokii/ui

## [3.0.0](https://github.com/RokiiApp/app/compare/ui-v2.0.15...ui-v3.0.0) (2026-12-31)


### ⚠ BREAKING CHANGES

* create new plugins runtime, refactor plugins API, add bun runtime
* prepare next gen API for extensions

### Features

* Recover sidebar in API for list items ([e6f15a4](https://github.com/RokiiApp/app/commit/e6f15a4f4b7a056ab6231e7e199ed899ecf47906))


### Bug Fixes

* force ci run ([8cb8e3d](https://github.com/RokiiApp/app/commit/8cb8e3dfb74d1790a41dfc534c128557b619f47c))


### Miscellaneous Chores

* create new plugins runtime, refactor plugins API, add bun runtime ([14542d7](https://github.com/RokiiApp/app/commit/14542d7fba6b0ad72f7c8b2dabf28721b3748f8d))
* prepare next gen API for extensions ([b0f14c5](https://github.com/RokiiApp/app/commit/b0f14c5b6519228452de3bb5050b794a89753095))

## [2.0.15](https://github.com/RokiiApp/app/compare/ui-v2.0.14...ui-v2.0.15) (2024-09-12)


### Bug Fixes

* Force release ([e815c8b](https://github.com/RokiiApp/app/commit/e815c8bf6d7b72d6e4791d4760b3d70eb6cadbed))

## [2.0.14](https://github.com/RokiiApp/app/compare/ui-v2.0.13...ui-v2.0.14) (2024-03-14)


### Bug Fixes

* force release ([dad5884](https://github.com/RokiiApp/app/commit/dad5884f88c335bc2581893c2790f572b75b0a73))

## [2.0.13](https://github.com/RokiiApp/app/compare/ui-v2.0.12...ui-v2.0.13) (2024-03-04)


### Bug Fixes

* build scripts ([9e6684b](https://github.com/RokiiApp/app/commit/9e6684b76b44ce548e9c766e96e4f840846a151c))
* force release ([9bac4b2](https://github.com/RokiiApp/app/commit/9bac4b2e4184a9ff5b809ed1de8a3f300868e9bc))

## [2.0.12](https://github.com/RokiiApp/app/compare/ui-v2.0.11...ui-v2.0.12) (2024-02-19)


### Bug Fixes

* force release ([c0f78a7](https://github.com/RokiiApp/app/commit/c0f78a7ebd0cf6b37da2dfc47321231446ae7dde))

## [2.0.11](https://github.com/RokiiApp/app/compare/ui-v2.0.10...ui-v2.0.11) (2024-02-19)


### Bug Fixes

* force release ([2396d8f](https://github.com/RokiiApp/app/commit/2396d8f1a3f5dba2eff5929fc71cac2940eaf8a0))

## [2.0.10](https://github.com/RokiiApp/app/compare/ui-v2.0.9...ui-v2.0.10) (2024-02-19)


### Bug Fixes

* force release ([24407ac](https://github.com/RokiiApp/app/commit/24407ac90d42d775cd720c2fa539a24da0b54acf))

## [2.0.9](https://github.com/RokiiApp/app/compare/ui-v2.0.8...ui-v2.0.9) (2024-02-19)


### Bug Fixes

* force release ([8536650](https://github.com/RokiiApp/app/commit/85366504572a6193993f1d265936168a6868e5d0))

## [2.0.8](https://github.com/RokiiApp/app/compare/ui-v2.0.7...ui-v2.0.8) (2024-02-19)


### Bug Fixes

* force release ([5b6607b](https://github.com/RokiiApp/app/commit/5b6607b697700de5f557c7955bd0c6887969a1eb))

## [2.0.7](https://github.com/RokiiApp/app/compare/ui-v2.0.6...ui-v2.0.7) (2024-02-19)


### Bug Fixes

* package description ([89cd54b](https://github.com/RokiiApp/app/commit/89cd54bf32f21ad4821f1b945b177786b3d94d67))

## [2.0.6](https://github.com/RokiiApp/app/compare/ui-v2.0.5...ui-v2.0.6) (2024-02-19)


### Bug Fixes

* unify licenses and setup ci publish ([007dd21](https://github.com/RokiiApp/app/commit/007dd21d0d927ed2287c11de42eb87e73f96fecc))

## [2.0.5](https://github.com/RokiiApp/app/compare/ui-v2.0.4...ui-v2.0.5) (2024-02-19)


### Bug Fixes

* update core packages ([0f06250](https://github.com/RokiiApp/app/commit/0f06250c60db08cb6a73c1e88871a187f2310fdc))

## 2.0.4

### Patch Changes

- rename parameter of invoke function and get image from Rokii api

## 2.0.3

### Patch Changes

- fa60cc5: fix bundling problems

## 2.0.2

### Patch Changes

- 4cf3e5b: Bundle for vrowser, not node
- 8a89fdc: Update core deps

## 2.0.1

### Patch Changes

- 1eeb4f3: Prepare packages for monorepo with plugins

  Also linked dependencies to root package.json so they use the same versions for react, typescript...

## 2.0.0

### Major Changes

- adb69e2: Prepare packages for migration to Tauri

  Removed electron remote from @rokii/ui, deleted some types from the settings.

  Also added a command to get the icons in windows. The command invokes a native code in the tauri app.

### Patch Changes

- 292baf3: Update minor deps

## 1.0.2

### Patch Changes

- fix dynamic styles with css vars

## 1.0.1

### Patch Changes

- 51af9a5: Solved bundling issues and type definitions
