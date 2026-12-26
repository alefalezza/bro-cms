/** Turns Bro JSON into data for standard Astro pages. Managed by Bro: upgrades replace this file. */
import config from '../config.json'
import sections from '../sections.json'
import {
  isValidSlug, parseNavigation, parsePage, parseSiteDefinition, type Menu, type MenuItem, type PageDocument,
} from './contract'

export interface BroPage extends PageDocument { slug: string }
export interface BroMenuItem { label: string; href: string; children: BroMenuItem[] }

const { websiteName, pagesPrefix = '' } = config as { websiteName: string; pagesPrefix?: string }
export { websiteName }

// Globs, unlike imports, allow these files to be missing.
const pageFiles = import.meta.glob('/bro/pages/**/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const navigationFiles = import.meta.glob('/bro/navigation.json', { eager: true, import: 'default' }) as Record<string, unknown>

const definition = parseSiteDefinition(sections)
const pages: BroPage[] = Object.entries(pageFiles).map(([file, value]) => {
  const path = file.slice(1)
  const slug = path.slice('bro/pages/'.length, -'.json'.length)
  if (!isValidSlug(slug)) throw new Error(`Invalid Bro content: ${path} has an invalid file name`)
  return { ...parsePage(value, definition, path), slug }
})
const menus: Menu[] = parseNavigation(Object.values(navigationFiles)[0] ?? [], pages.map(({ slug }) => slug))

export function getBroPages(): BroPage[] {
  return pages
}

export function getBroPage(slug: string): BroPage | undefined {
  return pages.find((page) => page.slug === slug)
}

/** Returns an empty list when the menu does not exist. */
export function getBroMenu(name: string): BroMenuItem[] {
  return (menus.find((menu) => menu.name === name)?.pageTree ?? []).map(toMenuItem)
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
