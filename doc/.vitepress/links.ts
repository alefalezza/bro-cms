/** Identifier that GitHub gives to a heading, so that the same links work on GitHub and on the website. */
export function githubSlug(heading: string): string {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

/** Address on the website of a link written for GitHub, where `README.md` is the index. */
export function websiteLink(href: string): string {
  return href.replace(/^(\.\/)?README\.md(?=#|$)/, '$1index.md')
}

/**
 * Links between the generated pages that lead to a page or heading that does not exist.
 * `pages` has the HTML of each page by its path below `base`.
 */
export function findBrokenLinks(pages: ReadonlyMap<string, string>, base: string): { page: string; href: string }[] {
  const site = new URL(base, 'https://guide.invalid')
  const headings = new Map([...pages].map(([page, html]) => [page, new Set(Array.from(html.matchAll(/\sid="([^"]*)"/g), ([, id]) => id))]))
  return [...pages].flatMap(([page, html]) => Array.from(html.matchAll(/<a\s[^>]*?href="([^"]*)"/g), ([, href]) => href).filter((href) => {
    const { origin, pathname, hash } = new URL(href.replaceAll('&amp;', '&'), new URL(page, site))
    // Everything outside the guide, such as Bro and other websites, is not checked.
    if (origin !== site.origin || !pathname.startsWith(site.pathname)) return false
    const target = headings.get(decodeURIComponent(pathname.slice(site.pathname.length)) || 'index.html')
    return !target || (hash !== '' && !target.has(decodeURIComponent(hash.slice(1))))
  }).map((href) => ({ page, href })))
}
