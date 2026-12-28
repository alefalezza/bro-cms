import { parseLanguages, type LanguageSettings } from '../../site/bro/astro/languages'

/** Languages in the text of `bro/config.json`: null for a Site with one, `invalid` when a developer broke the settings. */
export function readLanguageSettings(config: string): LanguageSettings | null | 'invalid' {
  try {
    return parseLanguages((JSON.parse(config) as { languages?: unknown }).languages)
  } catch {
    return 'invalid'
  }
}

/** Replaces only the languages; null removes them. */
export function writeLanguageSettings(config: string, languages: LanguageSettings | null): string {
  const { languages: _previous, ...others } = JSON.parse(config)
  return `${JSON.stringify({ ...others, ...(languages && { languages }) }, null, 2)}\n`
}
