import type { LanguageSettings } from '../../../site/bro/astro/languages'
import { languageQuery } from './useSiteLanguage'

/** Beside the editors of the Pages: the underscore, not allowed in their addresses, keeps it apart from them. */
export const newPageRoute = 'pages/_new'
export const parentParameter = 'sotto'
export const nameParameter = 'nome'

interface NewPageProposal {
  language: string | undefined
  languages: LanguageSettings | null
  /** Slug above the new Page. */
  parent?: string
  /** Last part of the address. */
  name?: string
}

/** Path, inside the area of a Site, of the form that creates a Page. */
export function newPagePath({ language, languages, parent, name }: NewPageProposal): string {
  const parameters = new URLSearchParams(languageQuery(language, languages))
  if (parent) parameters.set(parentParameter, parent)
  if (name) parameters.set(nameParameter, name)
  return parameters.size > 0 ? `${newPageRoute}?${parameters}` : newPageRoute
}
