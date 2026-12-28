import { describe, expect, it } from 'vitest'
import { buildPageTree, planPageMove, type PageNode } from './pageTree'

const tree = (...slugs: string[]) => buildPageTree(slugs.map((slug) => ({ slug, title: slug, address: `/${slug}/` })))
/** Segments without a Page are in brackets. */
const outline = (nodes: PageNode[]): string =>
  nodes.map(({ slug, page, children }) => (page ? slug : `[${slug}]`) + (children.length ? `(${outline(children)})` : '')).join(' ')

describe('page tree', () => {
  it('places Pages below the address they continue, with the home page first', () => {
    expect(outline(tree('servizi/consulenza/fiscale', 'servizi-extra', 'azienda', 'servizi/consulenza', 'index', 'servizi')))
      .toBe('index azienda servizi(servizi/consulenza(servizi/consulenza/fiscale)) servizi-extra')
  })

  it('places the Pages of a language beside its home, also when it is missing', () => {
    const english = (...slugs: string[]) => outline(buildPageTree(slugs.map((slug) => ({ slug, title: slug, address: '' })), 'en'))

    expect(english('en/about/team', 'en/about', 'en')).toBe('en en/about(en/about/team)')
    expect(english('en/about')).toBe('en/about')
  })

  it('shows segments without a Page', () => {
    expect(outline(tree('notizie/2026/evento'))).toBe('[notizie]([notizie/2026](notizie/2026/evento))')
  })
})

describe('page move', () => {
  const slugs = ['a', 'a/b', 'a/b/b', 'ab', 'a/b/c']

  it('includes only the subpages, each after the one whose address it takes', () => {
    expect(planPageMove(slugs, 'a/b', 'a')).toEqual([
      { slug: 'a/b', newSlug: 'a' }, { slug: 'a/b/b', newSlug: 'a/b' }, { slug: 'a/b/c', newSlug: 'a/c' },
    ])
    expect(planPageMove(slugs, 'ab', 'index')).toEqual([{ slug: 'ab', newSlug: 'index' }])
  })

  it('is refused below the Page itself or, with subpages, to the home page', () => {
    expect(() => planPageMove(slugs, 'a', 'a/b/a')).toThrow('address-inside-itself')
    expect(() => planPageMove(slugs, 'a', 'index')).toThrow('home-with-subpages')
  })
})
