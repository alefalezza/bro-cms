/** Turns Bro JSON into data for standard Astro pages. Managed by Bro: upgrades replace this file. */
import config from '../config.json'
import sections from '../sections.json'
import {
  isValidSlug, menuLanguage, parseNavigation, parsePage, parseSiteDefinition, type Menu, type MenuItem, type PageDocument,
} from './contract'
import { checkTranslations, homeSlug, languageName, languageOf, languageOfAddress, parseLanguages } from './languages'

export interface BroPage extends PageDocument {
  slug: string
  /** Undefined when the site has one language. */
  language?: string
  /** Whether this is the home of its language. */
  isHome: boolean
}
export interface BroTranslation { language: string; name: string; href: string; isCurrent: boolean }
export interface BroMenuItem { label: string; href: string; children: BroMenuItem[] }

const { websiteName, pagesPrefix = '' } = config as { websiteName: string; pagesPrefix?: string }
export { websiteName }
const languages = parseLanguages((config as { languages?: unknown }).languages)

// Globs, unlike imports, allow these files to be missing.
const pageFiles = import.meta.glob('/bro/pages/**/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const navigationFiles = import.meta.glob('/bro/navigation.json', { eager: true, import: 'default' }) as Record<string, unknown>

const definition = parseSiteDefinition(sections)
const pages: BroPage[] = Object.entries(pageFiles).map(([file, value]) => {
  const path = file.slice(1)
  const slug = path.slice('bro/pages/'.length, -'.json'.length)
  if (!isValidSlug(slug)) throw new Error(`Invalid Bro content: ${path} has an invalid file name`)
  const language = languageOf(slug, languages)
  const isHome = slug === (languages ? homeSlug(language!, languages) : 'index')
  return { ...parsePage(value, definition, path), slug, language, isHome }
})
checkTranslations(pages, languages)
const menus: Menu[] = parseNavigation(Object.values(navigationFiles)[0] ?? [], pages.map(({ slug }) => slug), undefined, languages)

export function getBroPages(): BroPage[] {
  return pages
}

export function getBroPage(slug: string): BroPage | undefined {
  return pages.find((page) => page.slug === slug)
}

/** Includes the page itself, in the order of the settings; empty without translations. */
export function getBroTranslations(page: BroPage): BroTranslation[] {
  if (!languages || page.translationGroup === undefined) return []
  const translations = [languages.default, ...languages.others].flatMap((language) => {
    const found = pages.find((other) => other.translationGroup === page.translationGroup && other.language === language)
    return found ? [{ language, name: languageName(language), href: siteUrl(pagePath(found.slug)), isCurrent: found.slug === page.slug }] : []
  })
  return translations.length > 1 ? translations : []
}

/** Language of `x-default` links; undefined when the site has one language. */
export const defaultLanguage: string | undefined = languages?.default

/** Home of the page's language, or of the site when that language has no home. */
export function getBroHome(page: BroPage): string {
  const isTranslated = page.language !== defaultLanguage && pages.some(({ slug }) => slug === page.language)
  return siteUrl(isTranslated ? pagePath(page.language!) : '/')
}

/**
 * Menu of a language, or of the default one when that language has no menu with this name.
 * Returns an empty list when neither exists.
 */
export function getBroMenu(name: string, language = defaultLanguage): BroMenuItem[] {
  const find = (wanted: string | undefined) => menus.find((menu) => menu.name === name && menuLanguage(menu, languages) === wanted)
  return ((languages && find(language)) ?? find(defaultLanguage))?.pageTree.map(toMenuItem) ?? []
}

/** Language of any page of the site, also of those written by developers, from its complete address. */
export function getBroLanguage({ pathname }: URL): string | undefined {
  return languageOfAddress(pathname, import.meta.env.BASE_URL, pagesPrefix, languages)
}

function toMenuItem({ label, slug, url, children }: MenuItem): BroMenuItem {
  return { label, href: siteUrl(slug === undefined ? url! : pagePath(slug)), children: children.map(toMenuItem) }
}

function pagePath(slug: string): string {
  return `/${[pagesPrefix, slug === 'index' ? '' : slug].filter(Boolean).map((part) => `${part}/`).join('')}`
}

/** Adds the Astro base path to addresses inside the site; leaves every other address unchanged. */
export function siteUrl(address: string): string {
  if (!address.startsWith('/') || address.startsWith('//')) return address
  return import.meta.env.BASE_URL.replace(/\/$/, '') + address
}
