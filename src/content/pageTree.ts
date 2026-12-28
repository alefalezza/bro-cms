import { CmsError } from '../cmsError'
import type { PageView } from './contentView'

type TreePage = Pick<PageView, 'slug' | 'title' | 'address'>

export interface PageNode<Page extends TreePage = TreePage> {
  slug: string
  /** Null when only the address of a subpage contains this segment. */
  page: Page | null
  children: PageNode<Page>[]
}

/**
 * Pages ordered by address, each below the Page or segment that its address continues. The home page comes first,
 * with the others beside it: `home` is its slug, which in another language also starts every address.
 */
export function buildPageTree<Page extends TreePage>(pages: Page[], home = 'index'): PageNode<Page>[] {
  const roots: PageNode<Page>[] = []
  const nodes = new Map<string, PageNode<Page>>()
  const nodeAt = (slug: string): PageNode<Page> => {
    const known = nodes.get(slug)
    if (known) return known
    const node: PageNode<Page> = { slug, page: null, children: [] }
    nodes.set(slug, node)
    const parent = parentSlug(slug)
    ;(parent && parent !== home ? nodeAt(parent).children : roots).push(node)
    return node
  }
  for (const page of pages) nodeAt(page.slug).page = page
  const sort = (level: PageNode<Page>[]) => {
    level.sort((first, second) => Number(second.slug === home) - Number(first.slug === home) || first.slug.localeCompare(second.slug))
    level.forEach(({ children }) => sort(children))
  }
  sort(roots)
  return roots
}

/** Every node, each before its children. */
export function flattenTree<Page extends TreePage>(tree: PageNode<Page>[]): PageNode<Page>[] {
  return tree.flatMap((node) => [node, ...flattenTree(node.children)])
}

/** Empty for a Page at the first level. */
export function parentSlug(slug: string): string {
  return slug.slice(0, Math.max(0, slug.lastIndexOf('/')))
}

export function lastSegment(slug: string): string {
  return slug.slice(slug.lastIndexOf('/') + 1)
}

export function joinSlug(parent: string, name: string): string {
  return parent ? `${parent}/${name}` : name
}

export function isBelow(slug: string, ancestor: string): boolean {
  return slug.startsWith(`${ancestor}/`)
}

/**
 * Slugs before and after moving a Page with its subpages. In this order every new slug is free
 * when its turn comes, even if another Page of the same section had it.
 */
export function planPageMove(slugs: string[], slug: string, newSlug: string): { slug: string; newSlug: string }[] {
  if (isBelow(newSlug, slug)) throw new CmsError('address-inside-itself')
  const subpages = slugs.filter((candidate) => isBelow(candidate, slug)).sort((first, second) => first.length - second.length)
  if (newSlug === 'index' && subpages.length > 0) throw new CmsError('home-with-subpages')
  return [slug, ...subpages].map((candidate) => ({ slug: candidate, newSlug: newSlug + candidate.slice(slug.length) }))
}
