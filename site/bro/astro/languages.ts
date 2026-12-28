/** Rules for the languages of a site. The CMS and the Astro adapter use this same file. Managed by Bro: upgrades replace it. */
export interface LanguageSettings {
  default: string
  /** Never empty: a site with one language has no settings. */
  others: string[]
}

/** The parts of a page that tell its translations. The group is ignored when the site has one language. */
export interface TranslatablePage { slug: string; translationGroup?: unknown }

/** Language, then optional script and region: `en`, `pt-br`, `zh-hant`. Always a valid segment of an address. */
const CODE = /^[a-z]{2,3}(?:-[a-z]{4})?(?:-[a-z]{2})?$/

export function isLanguageCode(value: unknown): value is string {
  return typeof value === 'string' && CODE.test(value)
}

function fail(path: string, problem: string): never {
  throw new Error(`Invalid Bro content: ${path} ${problem}`)
}

/** Null when the site has one language. Throws when the value is invalid. */
export function parseLanguages(value: unknown, path = 'bro/config.json'): LanguageSettings | null {
  if (value === undefined) return null
  const at = `${path}: languages`
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return fail(at, 'must be an object')
  const { default: main, others } = value as Record<string, unknown>
  if (!isLanguageCode(main)) return fail(`${at}.default`, 'must be a language code')
  if (!Array.isArray(others) || others.length === 0) return fail(`${at}.others`, 'must be a non-empty array')
  const known = new Set([main])
  others.forEach((code, index) => {
    if (!isLanguageCode(code)) fail(`${at}.others[${index}]`, 'must be a language code')
    if (known.has(code)) fail(`${at}.others[${index}]`, `is duplicated: ${code}`)
    known.add(code)
  })
  return { default: main, others: [...others] as string[] }
}

/** Undefined when the site has one language: Bro does not know which. */
export function languageOf(slug: string, languages: LanguageSettings): string
export function languageOf(slug: string, languages: LanguageSettings | null): string | undefined
export function languageOf(slug: string, languages: LanguageSettings | null): string | undefined {
  if (!languages) return undefined
  const [first] = slug.split('/')
  return languages.others.includes(first) ? first : languages.default
}

/** Language of a complete address, also of a page written by a developer. `base` is the directory of the site. */
export function languageOfAddress(pathname: string, base: string, pagesPrefix: string, languages: LanguageSettings | null): string | undefined {
  const withoutParent = (path: string, parent: string) => (path.startsWith(`${parent}/`) ? path.slice(parent.length) : path)
  const inSite = withoutParent(pathname, base.replace(/\/$/, ''))
  const address = pagesPrefix ? withoutParent(inSite, `/${pagesPrefix}`) : inSite
  // `build.format: 'file'` adds the ending.
  return languageOf(address.slice(1).replace(/\.html$/, ''), languages)
}

/** Slug of the home of a language. */
export function homeSlug(language: string, languages: LanguageSettings): string {
  return language === languages.default ? 'index' : language
}

/** Name of a language in that language, such as "English", or its code when the runtime does not know it. */
export function languageName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code
  } catch {
    return code
  }
}

/** Slugs of the pages that would be translations of each other in the same language, together. */
export function findTranslationConflicts(pages: Iterable<TranslatablePage>, languages: LanguageSettings | null): string[][] {
  if (!languages) return []
  const slugs = new Map<string, string[]>()
  for (const { slug, translationGroup } of pages) {
    if (typeof translationGroup !== 'string') continue
    const key = JSON.stringify([translationGroup, languageOf(slug, languages)])
    slugs.set(key, [...slugs.get(key) ?? [], slug])
  }
  return [...slugs.values()].filter((group) => group.length > 1)
}

/** Refuses invalid translation groups, naming the files. */
export function checkTranslations(pages: TranslatablePage[], languages: LanguageSettings | null): void {
  if (!languages) return
  for (const { slug, translationGroup } of pages) {
    if (translationGroup === undefined || (typeof translationGroup === 'string' && translationGroup.trim())) continue
    fail(`bro/pages/${slug}.json: translationGroup`, 'must be a non-empty string')
  }
  const [conflict] = findTranslationConflicts(pages, languages)
  if (conflict) fail(conflict.map((slug) => `bro/pages/${slug}.json`).join(', '), 'are translations of the same page in one language')
}
