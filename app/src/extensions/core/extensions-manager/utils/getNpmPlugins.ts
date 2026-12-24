import type { Extension, NPMResponse } from '../types'
import { fetch } from "@tauri-apps/plugin-http"

const sortByPopularity = (a: Extension, b: Extension) => b.score.detail.popularity - a.score.detail.popularity

/**
 * API endpoint to search all Rokii extensions
*/
const EXTENSIONS_SCOPE = '@rokii-plugins'
const EXTENSIONS_API_URL = `https://registry.npmjs.org/-/v1/search?from=0&size=500&text=${encodeURIComponent(EXTENSIONS_SCOPE)}`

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

    return sortedExtensions.map((p) => ({
      name: p.package.name,
      lastVersion: p.package.version,
      description: p.package.description,
      homepage: p.package.links.homepage,
      repo: p.package.links.repository
    }))
  } catch (err) {
    console.log(err)
    return []
  }
}


