// Downloads the Bun binary bundled with the app as the plugin runtime (Tauri `externalBin`).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'

const VERSION = '1.5.0'

/** Release asset and SHA-256 (from the release SHASUMS256.txt) by Rust target triple */
const TARGETS = {
  'x86_64-unknown-linux-gnu': ['bun-linux-x64', 'a88270d43012c3dd0bf41f1977af753851c383b179c889ae1dba822c43533b8e']
}

const triple = process.env.TAURI_ENV_TARGET_TRIPLE
  ?? execFileSync('rustc', ['-vV'], { encoding: 'utf8' }).match(/^host: (.+)$/m)[1]

const target = TARGETS[triple]
if (!target) throw new Error(`Rokii only supports Linux x86_64, not "${triple}"`)

const [asset, checksum] = target
const directory = fileURLToPath(new URL('../src-tauri/binaries/', import.meta.url))
const destination = `${directory}rokii-bun-${triple}`

const isUpToDate = () => {
  if (!existsSync(destination)) return false
  try {
    return execFileSync(destination, ['--version'], { encoding: 'utf8' }).trim() === VERSION
  } catch {
    return false
  }
}

/** Returns the content of the first file in the zip whose name ends with `name` */
const unzip = (zip, name) => {
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06'))
  let offset = zip.readUInt32LE(end + 16)

  for (let entry = 0; entry < zip.readUInt16LE(end + 10); entry++) {
    const method = zip.readUInt16LE(offset + 10)
    const size = zip.readUInt32LE(offset + 20)
    const nameLength = zip.readUInt16LE(offset + 28)
    const local = zip.readUInt32LE(offset + 42)

    if (zip.toString('utf8', offset + 46, offset + 46 + nameLength).endsWith(name)) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const data = zip.subarray(start, start + size)
      return method === 0 ? data : inflateRawSync(data)
    }

    offset += 46 + nameLength + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32)
  }

  throw new Error(`"${name}" not found in the archive`)
}

if (isUpToDate()) {
  console.log(`Bun ${VERSION} already available for ${triple}`)
} else {
  const url = `https://github.com/oven-sh/bun/releases/download/bun-v${VERSION}/${asset}.zip`
  console.log(`Downloading ${url}`)

  const response = await fetch(url)
  if (!response.ok) throw new Error(`Bun download failed: ${response.status}`)
  const zip = Buffer.from(await response.arrayBuffer())

  const actual = createHash('sha256').update(zip).digest('hex')
  if (actual !== checksum) throw new Error(`Checksum mismatch for ${asset}.zip: ${actual}`)

  mkdirSync(directory, { recursive: true })
  writeFileSync(destination, unzip(zip, '/bun'))
  chmodSync(destination, 0o755)
  console.log(`Saved ${destination}`)
}
