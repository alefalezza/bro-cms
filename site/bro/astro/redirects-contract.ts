/** Rules for redirects. The CMS and the Astro adapter use this same file. Managed by Bro: upgrades replace it. */
import { isMenuAddress, type JsonObject } from './contract'

export interface Redirect extends JsonObject {
  /** Address inside the site, without the base path of the project. */
  from: string
  /** Exactly one of `slug` (a Bro Page) and `url` (any other destination) is present. */
  slug?: string
  url?: string
}

export type RedirectProblem = 'from-invalid' | 'from-duplicated' | 'from-is-file' | 'destination' | 'loop'

const problemDescriptions: Record<RedirectProblem, string> = {
  'from-invalid': 'has an invalid old address',
  'from-duplicated': 'repeats the old address of another redirect',
  'from-is-file': 'uses the address of a file in public/',
  destination: 'must have either the slug of an existing page or a valid url',
  loop: 'leads back to itself',
}

/** Addresses that differ only by the final slash are the same. */
export function addressKey(address: string): string {
  return address.replace(/\/$/, '')
}

/** Refuses files that the build writes for other pages: `index.html` and the error pages. */
function isOldAddress(value: string): boolean {
  return /^\/(?:[\w.~-]+(?:\/[\w.~-]+)*\/?)?$/.test(value)
    && !value.split('/').some((segment) => segment === '.' || segment === '..' || segment === 'index.html')
    && !/^\/(?:404|500)(?:\.html)?(?:\/|$)/.test(value)
}

interface SiteAddresses {
  /** Addresses where a page is shown instead of any redirect. */
  pages?: Iterable<string>
  /** Addresses of files, such as those in `public/`. */
  files?: Iterable<string>
}

/** Problems of each redirect, in the same order. */
export function findRedirectProblems(redirects: Redirect[], pageSlugs: Iterable<string>, addresses: SiteAddresses = {}): RedirectProblem[][] {
  const slugs = new Set(pageSlugs)
  const files = new Set(addresses.files)
  const pages = new Set([...addresses.pages ?? []].map(addressKey))
  const byAddress = new Map<string, Redirect>()
  for (const redirect of redirects) {
    if (!byAddress.has(addressKey(redirect.from))) byAddress.set(addressKey(redirect.from), redirect)
  }
  const active = new Map([...byAddress].filter(([address]) => !pages.has(address)))
  return redirects.map((redirect) => {
    const { from, slug, url } = redirect
    const hasDestination = slug === undefined ? url !== undefined && isMenuAddress(url) : url === undefined && slugs.has(slug)
    return [
      ...(isOldAddress(from) ? [] : ['from-invalid' as const]),
      ...(byAddress.get(addressKey(from)) === redirect ? [] : ['from-duplicated' as const]),
      ...(isFileAddress(from, files) ? ['from-is-file' as const] : []),
      ...(hasDestination ? [] : ['destination' as const]),
      ...(leadsBack(redirect, active) ? ['loop' as const] : []),
    ]
  })
}

/** The page of a redirect is a directory with an index file, so no file can have that name or the name of a parent. */
function isFileAddress(from: string, files: ReadonlySet<string>): boolean {
  const parts = addressKey(from).split('/')
  return files.has(`${addressKey(from)}/index.html`) || parts.some((_part, index) => files.has(parts.slice(0, index + 1).join('/')))
}

/** `byAddress` has only active redirects: reaching a page always ends the path. */
function leadsBack(start: Redirect, byAddress: ReadonlyMap<string, Redirect>): boolean {
  if (byAddress.get(addressKey(start.from)) !== start) return false
  const visited = new Set<Redirect>()
  let current: Redirect | undefined = start
  while (current?.url !== undefined && !visited.has(current)) {
    visited.add(current)
    const target = addressKey(current.url.replace(/[?#].*$/, ''))
    if (target === addressKey(start.from)) return true
    current = byAddress.get(target)
  }
  return false
}

/** Accepts redirects that may be incomplete, as long as their structure can be shown in the CMS. */
export function readRedirects(value: unknown, path = 'bro/redirects.json'): Redirect[] {
  const isText = (field: unknown) => field === undefined || typeof field === 'string'
  const isRedirect = (entry: unknown): entry is Redirect => {
    const redirect = entry as Partial<Redirect> | null
    return typeof redirect?.from === 'string' && isText(redirect.slug) && isText(redirect.url)
  }
  if (!Array.isArray(value) || !value.every(isRedirect)) throw new Error(`Invalid Bro content: ${path} must be a list of redirects with a "from" address`)
  return value
}

/** Circles are left to the CMS: they do not break the build, and the build cannot tell which redirects developer pages make inactive. */
export function parseRedirects(value: unknown, pageSlugs: Iterable<string>, path = 'bro/redirects.json'): Redirect[] {
  const redirects = readRedirects(value, path)
  findRedirectProblems(redirects, pageSlugs).forEach((problems, index) => {
    const problem = problems.find((candidate) => candidate !== 'loop')
    if (problem) throw new Error(`Invalid Bro content: ${path}: [${index}] ${problemDescriptions[problem]}: ${redirects[index].from}`)
  })
  return redirects
}

/** Astro sends the destination as an HTTP header while building, which accepts few characters. Existing `%` escapes are kept. */
export function encodeDestination(url: string): string {
  return url.replace(/[^\x21-\x7e]+|["<>]/g, encodeURIComponent)
}
