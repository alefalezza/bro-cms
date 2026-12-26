/** Turns Bro redirects into data for a standard Astro route. Managed by Bro: upgrades replace this file. */
import config from '../config.json'
import { getBroPages, siteUrl } from './content'
import { addressKey, encodeDestination, parseRedirects } from './redirects-contract'

// A glob, unlike an import, allows the file to be missing.
const files = import.meta.glob('/bro/redirects.json', { eager: true, import: 'default' }) as Record<string, unknown>

const { pagesPrefix = '' } = config as { pagesPrefix?: string }

/** `from` has no outer slashes, as Astro parameters require; it is undefined for the site root. */
export function getBroRedirects(): { from: string | undefined; to: string }[] {
  const slugs = getBroPages().map(({ slug }) => slug)
  const pageAddresses = new Set(slugs.map((slug) => addressKey(pageAddress(slug))))
  return parseRedirects(Object.values(files)[0] ?? [], slugs)
    // A Bro Page at the same address is shown instead.
    .filter(({ from }) => !pageAddresses.has(addressKey(from)))
    .map(({ from, slug, url }) => ({
      from: addressKey(from).slice(1) || undefined,
      to: encodeDestination(siteUrl(slug === undefined ? url! : pageAddress(slug))),
    }))
}

function pageAddress(slug: string): string {
  return `/${[pagesPrefix, slug === 'index' ? '' : slug].filter(Boolean).map((part) => `${part}/`).join('')}`
}
