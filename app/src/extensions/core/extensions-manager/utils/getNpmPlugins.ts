import type { Extension, NPMResponse } from '../types'
import { fetch } from "@tauri-apps/plugin-http"

const sortByPopularity = (a: Extension, b: Extension) => b.score.detail.popularity - a.score.detail.popularity

/**
 * API endpoint to search all Rokii extensions
*/
const EXTENSIONS_SCOPE = '@rokii-plugins'
const EXTENSIONS_API_URL =
  'https://registry.npmjs.org/-/v1/search?text=rokii&scope:rokii-plugins&size=250'

type PackageManifest = {
  minimumApiVersion?: unknown
  rokii?: {
    minimumApiVersion?: unknown
  }
}

const getMinimumApiVersion = async (
  name: string,
  version: string
): Promise<string | null> => {
  try {
    const manifestUrl =
      `https://registry.npmjs.org/${encodeURIComponent(name)}`
      + `/${encodeURIComponent(version)}`
    
    const manifest = await fetch(manifestUrl).then((res) => res.json()) as PackageManifest

    if (typeof manifest.minimumApiVersion === 'string') {
      return manifest.minimumApiVersion
    }

    return typeof manifest.rokii?.minimumApiVersion === 'string'
      ? manifest.rokii.minimumApiVersion
      : null
  } catch (err) {
    console.log(`Failed to read minimum API version for ${name}`, err)
    return null
  }
}

/**
 * Get all available plugins for Rokii
 */
export const getNPMPlugins = async () => {
  if (!navigator.onLine) return []

  try {
    const res: NPMResponse = await fetch(EXTENSIONS_API_URL).then((res) => res.json())
    const { objects: extensions } = res
    const scopedExtensions = extensions.filter(({ package: pkg }) =>
      pkg.name.startsWith(`${EXTENSIONS_SCOPE}/`)
    )

    const sortedExtensions = scopedExtensions.toSorted(sortByPopularity)

    return Promise.all(sortedExtensions.map(async (p) => {
      const minimumApiVersion = await getMinimumApiVersion(
        p.package.name,
        p.package.version
      )
      
      return {
        name: p.package.name,
        lastVersion: p.package.version,
        description: p.package.description,
        homepage: p.package.links.homepage,
        repo: p.package.links.repository,
        minimumApiVersion
      }
    }))
  } catch (err) {
    console.log(err)
    return []
  }
}


