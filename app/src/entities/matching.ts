/** What decides whether, and where, a result is listed for a term */
type Matchable = {
  title: string
  keywords?: string[]
  extension: string
  alwaysShow?: boolean
  fallback?: boolean
}

const matchesTerm = ({ title, keywords = [], extension, alwaysShow }: Matchable, term: string): boolean => {
  if (!term || alwaysShow) return true

  const search = term.toLowerCase()

  return title.toLowerCase().includes(search)
    || extension.toLowerCase().includes(search)
    // Either the term is the start of a keyword ("ext" for "extension"),
    // or it is a keyword followed by arguments ("test 1" for "test")
    || keywords.map(keyword => keyword.toLowerCase())
      .some(keyword => keyword.startsWith(search) || search.startsWith(`${keyword} `))
}

/** The results to list for a term: the matching ones, followed by the fallbacks */
export const filterResults = <T extends Matchable>(results: T[], term: string): T[] => {
  // Fallbacks take any input, so there must be some
  const hasInput = term.trim() !== ''
  const matches: T[] = []
  const fallbacks: T[] = []

  for (const result of results) {
    if (result.fallback) {
      if (hasInput) fallbacks.push(result)
    } else if (matchesTerm(result, term)) {
      matches.push(result)
    }
  }

  return matches.concat(fallbacks)
}
