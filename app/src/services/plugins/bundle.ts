/** Reading the bundle of a plugin: a .tar.gz made by `pnpm pack`, with its files in `package/` */
export type BundleFile = {
  /** Path inside the plugin folder, as segments */
  path: string[]
  content: Uint8Array
}

export const sha256 = async (data: Uint8Array<ArrayBuffer>) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')

/** Decompressed in chunks, to not freeze the window with a large bundle */
const gunzip = async (data: Uint8Array<ArrayBuffer>) => {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/**
 * The files of a bundle. Throws on anything which could be written outside the
 * plugin folder: links, extended headers and paths leaving `package/`.
 */
export const unpack = async (bundle: Uint8Array<ArrayBuffer>): Promise<BundleFile[]> => {
  const tar = await gunzip(bundle)
  const decoder = new TextDecoder()
  const text = (start: number, length: number) =>
    decoder.decode(tar.subarray(start, start + length)).split('\0')[0]!
  const files: BundleFile[] = []

  for (let offset = 0; offset + 512 <= tar.length && tar[offset] !== 0;) {
    const prefix = text(offset + 345, 155)
    const name = (prefix ? `${prefix}/` : '') + text(offset, 100)
    const size = parseInt(text(offset + 124, 12).trim() || '0', 8)
    const type = text(offset + 156, 1) || '0'

    if (type !== '0' && type !== '5') throw new Error(`Unsupported entry type "${type}" at ${name}`)
    const [root, ...path] = name.split('/').filter(segment => segment !== '' && segment !== '.')
    if (root !== 'package' || path.includes('..') || name.includes('\\')) throw new Error(`Unsafe path ${name}`)
    if (!Number.isSafeInteger(size) || size < 0) throw new Error(`Invalid size at ${name}`)

    if (type === '0') files.push({ path, content: tar.subarray(offset + 512, offset + 512 + size) })
    offset += 512 + Math.ceil(size / 512) * 512
  }

  return files
}
