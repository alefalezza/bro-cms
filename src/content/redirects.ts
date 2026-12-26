import { addressKey, type Redirect } from '../../site/bro/astro/redirects-contract'

export const redirectsPath = 'bro/redirects.json'

/** Files that turn redirects into pages. Sites activated by an earlier version may lack them. */
export const redirectSupportFiles = ['bro/astro/redirects-contract.ts', 'bro/astro/redirects.ts', 'src/pages/[...zBroRedirect].astro']

interface PageMove {
  slug: string
  newSlug: string
  newAddress: string
  /** Address that visitors may know; null when there is none to redirect. */
  publishedAddress: string | null
}

/** Redirects follow the Page, and its published address starts leading to it. */
export function movePageInRedirects(redirects: Redirect[], { slug, newSlug, newAddress, publishedAddress }: PageMove): Redirect[] {
  const followed = redirects.map((redirect) => (redirect.slug === slug ? { ...redirect, slug: newSlug } : redirect))
  const isPublished = ({ from }: Redirect) => publishedAddress !== null && addressKey(from) === addressKey(publishedAddress)
  const updated = publishedAddress === null ? followed : [...followed.filter((redirect) => !isPublished(redirect)), { from: publishedAddress, slug: newSlug }]
  // The Page may have returned to an address that led to it.
  return updated.filter((redirect) => redirect.slug !== newSlug || addressKey(redirect.from) !== addressKey(newAddress))
}

/** Updates redirects to Pages that have a new slug, and removes those to a deleted Page, which has null. */
export function followPagesInRedirects(redirects: Redirect[], newSlugs: ReadonlyMap<string, string | null>, addressOf: (slug: string) => string): Redirect[] {
  return redirects.flatMap((redirect) => {
    const newSlug = redirect.slug === undefined ? undefined : newSlugs.get(redirect.slug)
    if (newSlug === undefined) return [redirect]
    return newSlug === null || addressKey(redirect.from) === addressKey(addressOf(newSlug)) ? [] : [{ ...redirect, slug: newSlug }]
  })
}

/** Adds back the wanted redirects of GitHub at the position they had, unless another one uses the address. */
export function restoreRedirects(redirects: Redirect[], published: Redirect[], isWanted: (redirect: Redirect) => boolean): Redirect[] {
  return published.reduce((result, redirect, index) => {
    const keys = result.map(({ from }) => addressKey(from))
    if (!isWanted(redirect) || keys.includes(addressKey(redirect.from))) return result
    const earlier = new Set(published.slice(0, index).map(({ from }) => addressKey(from)))
    return result.toSpliced(keys.findLastIndex((candidate) => earlier.has(candidate)) + 1, 0, redirect)
  }, redirects)
}
