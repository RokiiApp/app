// Writes the licenses of everything Rokii ships, from what Cargo and pnpm installed.
// What they do not know about is in resources/licenses/OTHER-NOTICES.txt.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../', import.meta.url))
const output = join(app, 'src-tauri/resources/licenses/THIRD-PARTY-NOTICES.txt')

const run = (command, args) => execFileSync(command, args, { cwd: app, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })

/** The license files of a package folder */
const licenseTexts = directory => readdirSync(directory, { withFileTypes: true })
  .filter(entry => entry.isFile() && /^(licen[cs]e|copying|notice|unlicense)/i.test(entry.name))
  .map(entry => readFileSync(join(directory, entry.name), 'utf8').trim())

/** The crates compiled into the binary: neither build nor test dependencies */
const rustPackages = () => {
  const { packages, resolve } = JSON.parse(run('cargo', [
    'metadata', '--format-version=1', '--locked',
    '--manifest-path=src-tauri/Cargo.toml', '--filter-platform=x86_64-unknown-linux-gnu'
  ]))

  const nodes = new Map(resolve.nodes.map(node => [node.id, node]))
  const used = new Set([resolve.root])
  for (const id of used) {
    for (const dependency of nodes.get(id).deps) {
      if (dependency.dep_kinds.some(({ kind }) => kind === null)) used.add(dependency.pkg)
    }
  }
  used.delete(resolve.root)

  return packages.filter(({ id }) => used.has(id)).map(crate => ({
    name: crate.name,
    version: crate.version,
    license: crate.license,
    authors: crate.authors.join(', '),
    texts: licenseTexts(dirname(crate.manifest_path))
  }))
}

/** The npm packages of the app and of the workspace packages it uses */
const npmPackages = () => Object.values(JSON.parse(
  run('pnpm', ['--filter', 'rokii...', 'licenses', 'list', '--prod', '--json'])
)).flat().flatMap(({ name, versions, paths, license, author }) => paths.map((path, index) => ({
  name,
  version: versions[index],
  license,
  authors: author ?? '',
  texts: licenseTexts(path)
})))

/** Bun is shipped as a binary. Its license file lists what is linked into it */
const bunPackage = async () => {
  const [, version] = readFileSync(join(app, 'scripts/download-bun.mjs'), 'utf8').match(/const VERSION = '(.+)'/)
  const response = await fetch(`https://raw.githubusercontent.com/oven-sh/bun/bun-v${version}/LICENSE.md`)
  if (!response.ok) throw new Error(`Cannot download the license of Bun: ${response.status}`)
  return { name: 'bun', version, license: 'MIT, and those of its libraries', authors: 'Oven', texts: [(await response.text()).trim()] }
}

const packages = [await bunPackage(), ...rustPackages(), ...npmPackages()]
  .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))

const unknown = packages.filter(({ license, texts }) => !license && texts.length === 0)
if (unknown.length > 0) throw new Error(`No license found for: ${unknown.map(({ name }) => name).join(', ')}`)

/** Many packages share a text: each one is written once, after all its packages */
const byText = new Map()
for (const { name, version, license, authors, texts } of packages) {
  const text = texts.join('\n\n') ||
    `This package has no license file. It is published under ${license}${authors && ` by ${authors}`}.`
  const users = byText.get(text) ?? []
  byText.set(text, [...users, `${name} ${version} (${license ?? 'see below'})`])
}

const separator = `\n\n${'='.repeat(80)}\n`
const sections = [...byText].map(([text, users]) => `${users.join('\n')}\n\n${text}`)
writeFileSync(output, `Third-party software shipped with Rokii${separator}${sections.join(separator)}\n`)

const withoutFile = packages.filter(({ texts }) => texts.length === 0)
console.log(`Notices of ${packages.length} packages written to ${output}`)
console.log(`${withoutFile.length} without a license file: ${withoutFile.map(({ name }) => name).join(', ')}`)
