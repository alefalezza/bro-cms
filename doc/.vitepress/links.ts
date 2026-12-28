/** Identifier that GitHub gives to a heading, so that the same links work on GitHub and on the website. */
export function githubSlug(heading: string): string {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

/** Address on the website of a link written for GitHub, where `README.md` is the index. Refuses links that would work only on the website. */
export function websiteLink(href: string): string {
  const isExternal = /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href)
  const path = href.replace(/[?#].*$/, '')
  if (!isExternal && path && (path.startsWith('/') || /(^|\/)index\.md$|\.html$/.test(path) || !/\.\w+$/.test(path))) {
    throw new Error(`The link ${href} does not work on GitHub: use a relative link to a file, such as README.md or 04-pagine.md`)
  }
  return href.replace(/^(\.\/)?README\.md(?=#|$)/, '$1index.md')
}

/** A malformed address, such as `#100%`, stays as it is and so has no destination. */
function decode(address: string): string {
  try { return decodeURIComponent(address) } catch { return address }
}

/**
 * Links between the generated pages that lead to a page or heading that does not exist.
 * `pages` has the HTML of each page by its path below `base`; `files` has the paths of all generated files.
 */
export function findBrokenLinks(pages: ReadonlyMap<string, string>, files: ReadonlySet<string>, base: string): { page: string; href: string }[] {
  const site = new URL(base, 'https://guide.invalid')
  const headings = new Map([...pages].map(([page, html]) => [page, new Set(Array.from(html.matchAll(/\sid="([^"]*)"/g), ([, id]) => id))]))
  return [...pages].flatMap(([page, html]) => Array.from(html.matchAll(/<a\s[^>]*?href="([^"]*)"/g), ([, href]) => href).filter((href) => {
    const { origin, pathname, hash } = new URL(href.replaceAll('&amp;', '&'), new URL(page, site))
    // Everything outside the guide, such as Bro and other websites, is not checked.
    if (origin !== site.origin || !pathname.startsWith(site.pathname)) return false
    const path = decode(pathname.slice(site.pathname.length)) || 'index.html'
    const target = headings.get(path)
    // An image or a document has no headings.
    if (!target) return !files.has(path)
    return hash !== '' && !target.has(decode(hash.slice(1)))
  }).map((href) => ({ page, href })))
}
