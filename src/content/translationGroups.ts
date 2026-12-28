import { CmsError } from '../cmsError'

/** What tells the translations of a Page, now and on GitHub. */
export interface GroupedPage {
  slug: string
  /** Undefined when the Site has one language. */
  language?: string
  group?: string
  publishedGroup?: string
}

/** Every function returns new Pages and leaves out what it does not know, such as unreadable files. */
export function linkPages(pages: GroupedPage[], slug: string, other: string): GroupedPage[] {
  const [first, second] = [slug, other].map((wanted) => pages.find((page) => page.slug === wanted))
  if (!first || !second) throw new CmsError('content-missing')
  if (first === second || first.language === second.language) throw new CmsError('translation-taken')
  if (first.group !== undefined && first.group === second.group) return pages
  const isLinked = (page: GroupedPage) => [first, second].some((linked) => linked === page || (linked.group !== undefined && linked.group === page.group))
  const linked = pages.filter(isLinked)
  if (new Set(linked.map(({ language }) => language)).size < linked.length) throw new CmsError('translation-taken')
  // An identifier that is already on GitHub changes fewer Pages.
  const published = [first, second].find(({ group, publishedGroup }) => group !== undefined && group === publishedGroup)
  const group = published?.group ?? first.group ?? second.group ?? crypto.randomUUID()
  return pages.map((page) => (isLinked(page) ? { ...page, group } : page))
}

export function unlinkPage(pages: GroupedPage[], slug: string): GroupedPage[] {
  return pages.map((page) => (page.slug === slug ? { ...page, group: undefined } : page))
}

/**
 * After a discard, gives the Pages that are back their place among the translations: another Page that has taken it
 * in the meantime is unlinked, also when the other translations had left with it.
 */
export function restoreLinks(pages: GroupedPage[], restored: ReadonlySet<string>): GroupedPage[] {
  let result = pages
  for (const { slug, language, group } of pages.filter((page) => restored.has(page.slug))) {
    if (group === undefined || language === undefined) continue
    const isTaker = (page: GroupedPage) => page.slug !== slug && page.language === language
    const left = result.filter((page) => page.publishedGroup === group && page.group !== undefined && page.group !== group && !isTaker(page)
      && result.some((other) => other.group === page.group && isTaker(other)))
    const isFree = (page: GroupedPage) => !result.some((other) => other.group === group && other.language === page.language)
    result = result.map((page) => {
      if (left.includes(page) && isFree(page)) return { ...page, group }
      return page.group === group && page.publishedGroup !== group && isTaker(page) ? { ...page, group: undefined } : page
    })
  }
  return result
}

/**
 * Takes back the changes that no longer link anything, so that nothing without effect is left to publish.
 * `published` are the identifiers of every Page on GitHub, also of those deleted in the drafts.
 */
export function settleGroups(pages: GroupedPage[], published: string[]): GroupedPage[] {
  let result = pages
  const membersOf = (group: string) => result.filter((page) => page.group === group)
  for (const group of new Set(pages.map((page) => page.group))) {
    if (group === undefined) continue
    const members = membersOf(group)
    const [{ publishedGroup }] = members
    const hasOneOrigin = members.every((page) => page.publishedGroup === publishedGroup)
    if (publishedGroup === group || !hasOneOrigin || (members.length > 1 && publishedGroup === undefined)) continue
    const others = publishedGroup === undefined ? [] : membersOf(publishedGroup)
    // More Pages that would join others had been linked on purpose.
    if (members.length > 1 && others.length > 0) continue
    const isTaken = others.some(({ language }) => language !== undefined && language === members[0].language)
    result = result.map((page) => (members.includes(page) ? { ...page, group: isTaken ? undefined : publishedGroup } : page))
  }
  // A Page unlinked from Pages that were never its translations on GitHub has nothing to change there.
  return result.map((page) => {
    const { group, publishedGroup } = page
    if (group !== undefined || publishedGroup === undefined) return page
    const isAlone = membersOf(publishedGroup).length === 0 && published.filter((other) => other === publishedGroup).length <= 1
    return isAlone ? { ...page, group: publishedGroup } : page
  })
}

/** Translations of a Page, without the Page itself. */
export function findTranslations(pages: GroupedPage[], slug: string): GroupedPage[] {
  const group = pages.find((page) => page.slug === slug)?.group
  return group === undefined ? [] : pages.filter((page) => page.group === group && page.slug !== slug)
}
