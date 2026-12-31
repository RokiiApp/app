# @rokii/build

## [3.0.0](https://github.com/RokiiApp/app/compare/build-v2.0.15...build-v3.0.0) (2026-12-31)


### ⚠ BREAKING CHANGES

* create new plugins runtime, refactor plugins API, add bun runtime

### Features

* **packages/build:** Update build code & adapt to new vite version ([1b48b66](https://github.com/RokiiApp/app/commit/1b48b660be602095d998053bf758165ffb9587ae))


### Bug Fixes

* force ci run ([8cb8e3d](https://github.com/RokiiApp/app/commit/8cb8e3dfb74d1790a41dfc534c128557b619f47c))


### Miscellaneous Chores

* create new plugins runtime, refactor plugins API, add bun runtime ([14542d7](https://github.com/RokiiApp/app/commit/14542d7fba6b0ad72f7c8b2dabf28721b3748f8d))

## [2.0.15](https://github.com/RokiiApp/app/compare/build-v2.0.14...build-v2.0.15) (2024-09-12)


### Bug Fixes

* Force release ([e815c8b](https://github.com/RokiiApp/app/commit/e815c8bf6d7b72d6e4791d4760b3d70eb6cadbed))

## [2.0.14](https://github.com/RokiiApp/app/compare/build-v2.0.13...build-v2.0.14) (2024-03-14)


### Bug Fixes

* force release ([dad5884](https://github.com/RokiiApp/app/commit/dad5884f88c335bc2581893c2790f572b75b0a73))

## [2.0.13](https://github.com/RokiiApp/app/compare/build-v2.0.12...build-v2.0.13) (2024-03-05)


### Bug Fixes

* build options ([953f687](https://github.com/RokiiApp/app/commit/953f687d26f32b19c0ac2ac23ee678b1564929d2))

## [2.0.12](https://github.com/RokiiApp/app/compare/build-v2.0.11...build-v2.0.12) (2024-03-05)


### Bug Fixes

* include compiled files indistribution ([32dc405](https://github.com/RokiiApp/app/commit/32dc40560349c75ac618694f6ca24f51985afeae))

## [2.0.11](https://github.com/RokiiApp/app/compare/build-v2.0.10...build-v2.0.11) (2024-03-04)


### Bug Fixes

* migrate to vite ([81b6fac](https://github.com/RokiiApp/app/commit/81b6fac8d813bec2ad44c53a93e8521fde40932f)), closes [#24](https://github.com/RokiiApp/app/issues/24)

## [2.0.10](https://github.com/RokiiApp/app/compare/build-v2.0.9...build-v2.0.10) (2024-03-04)


### Bug Fixes

* force release ([9bac4b2](https://github.com/RokiiApp/app/commit/9bac4b2e4184a9ff5b809ed1de8a3f300868e9bc))

## [2.0.9](https://github.com/RokiiApp/app/compare/build-v2.0.8...build-v2.0.9) (2024-02-19)


### Bug Fixes

* remove duplicated license ([4db2b6e](https://github.com/RokiiApp/app/commit/4db2b6edb749fdd46ba50add5667cf8d97ca927c))

## [2.0.8](https://github.com/RokiiApp/app/compare/build-v2.0.7...build-v2.0.8) (2024-02-19)


### Bug Fixes

* force release ([c0f78a7](https://github.com/RokiiApp/app/commit/c0f78a7ebd0cf6b37da2dfc47321231446ae7dde))

## [2.0.7](https://github.com/RokiiApp/app/compare/build-v2.0.6...build-v2.0.7) (2024-02-19)


### Bug Fixes

* force release ([2396d8f](https://github.com/RokiiApp/app/commit/2396d8f1a3f5dba2eff5929fc71cac2940eaf8a0))

## [2.0.6](https://github.com/RokiiApp/app/compare/build-v2.0.5...build-v2.0.6) (2024-02-19)


### Bug Fixes

* force release ([24407ac](https://github.com/RokiiApp/app/commit/24407ac90d42d775cd720c2fa539a24da0b54acf))

## [2.0.5](https://github.com/RokiiApp/app/compare/build-v2.0.4...build-v2.0.5) (2024-02-19)


### Bug Fixes

* force release ([8536650](https://github.com/RokiiApp/app/commit/85366504572a6193993f1d265936168a6868e5d0))

## [2.0.4](https://github.com/RokiiApp/app/compare/build-v2.0.3...build-v2.0.4) (2024-02-19)


### Bug Fixes

* force release ([5b6607b](https://github.com/RokiiApp/app/commit/5b6607b697700de5f557c7955bd0c6887969a1eb))

## [2.0.3](https://github.com/RokiiApp/app/compare/build-v2.0.2...build-v2.0.3) (2024-02-19)


### Bug Fixes

* update core packages ([0f06250](https://github.com/RokiiApp/app/commit/0f06250c60db08cb6a73c1e88871a187f2310fdc))

## 2.0.2

### Patch Changes

- 6a66c39: Use css-modules v2.7 as 3 is broken on windows

## 2.0.1

### Patch Changes

- a701fa2: update important deps (esbuild)
- 8a89fdc: Update core deps
- 83ef7eb: Remove css module plugin

## 2.0.0

### Major Changes

- 2426d0e: Update build package to support _only_ the tauri version of Rokii.

  The path to the symlink has changed and also the way we get the name of the plugin (without scope)

### Patch Changes

- 1eeb4f3: Prepare packages for monorepo with plugins

  Also linked dependencies to root package.json so they use the same versions for react, typescript...

## 1.0.1

### Patch Changes

- 292baf3: Update minor deps
