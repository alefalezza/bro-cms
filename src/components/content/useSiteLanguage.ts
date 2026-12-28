import { useSearchParams } from 'react-router-dom'
import { homeSlug, type LanguageSettings } from '../../../site/bro/astro/languages'
import type { ContentView } from '../../content/contentView'
import { useContent } from './contentContext'

const parameter = 'lingua'

/** Language that Pages and menus show, from the address of the screen. Both are empty when the Site has one language. */
export function useSiteLanguage(): { languages: LanguageSettings | null; language: string | undefined } {
  const { view } = useContent()
  const [parameters] = useSearchParams()
  const languages = view.languages === 'invalid' ? null : view.languages
  const chosen = parameters.get(parameter)
  return { languages, language: languages?.others.find((code) => code === chosen) ?? languages?.default }
}

/** End of the address of a screen that shows a language. */
export function languageQuery(language: string | undefined, languages: ContentView['languages']): string {
  return firstLevel(language, languages) && `?${parameter}=${language}`
}

/** What the slugs at the first level of a language continue: empty for the default one. */
export function firstLevel(language: string | undefined, languages: ContentView['languages']): string {
  return language && languages && languages !== 'invalid' && language !== languages.default ? language : ''
}

/** Slug of the home of a language. */
export function homeOf(language: string | undefined, languages: ContentView['languages']): string {
  return language && languages && languages !== 'invalid' ? homeSlug(language, languages) : 'index'
}
