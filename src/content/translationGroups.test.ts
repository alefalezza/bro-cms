import { describe, expect, it } from 'vitest'
import { linkPages, restoreLinks, settleGroups, unlinkPage, type GroupedPage } from './translationGroups'

/** A Page with its group now and on GitHub. */
const page = (slug: string, group?: string, publishedGroup?: string): GroupedPage =>
  ({ slug, language: /^(en|de)\b/.exec(slug)?.[0] ?? 'it', group, publishedGroup })
const groups = (pages: GroupedPage[]) => Object.fromEntries(pages.map(({ slug, group }) => [slug, group]))

describe('linked Pages', () => {
  it('share the identifier that is already on GitHub, with every Page of both groups', () => {
    expect(groups(linkPages([page('a', 'new'), page('de/a', 'new'), page('en/a', 'old', 'old')], 'a', 'en/a'))).toEqual({ a: 'old', 'de/a': 'old', 'en/a': 'old' })
  })

  it('are refused when two of them would have the same language', () => {
    expect(() => linkPages([page('a', 'x'), page('en/a', 'x'), page('en/b')], 'a', 'en/b')).toThrow('translation-taken')
    expect(() => linkPages([page('a'), page('b')], 'a', 'b')).toThrow('translation-taken')
  })
})

describe('settled groups', () => {
  it('take back two groups joined and then separated', () => {
    const joined = linkPages([page('a', 'x', 'x'), page('en/a', 'y', 'y'), page('de/a', 'y', 'y')], 'a', 'en/a')

    expect(groups(settleGroups(unlinkPage(joined, 'a'), ['x', 'y', 'y']))).toEqual({ a: 'x', 'en/a': 'y', 'de/a': 'y' })
  })

  it('keep a Page unlinked from its published translations', () => {
    expect(groups(settleGroups([page('a', undefined, 'x'), page('en/a', 'x', 'x')], ['x', 'x']))).toEqual({ a: undefined, 'en/a': 'x' })
  })

  it('do not return a Page to a place taken by another', () => {
    expect(groups(settleGroups([page('a', 'x', 'x'), page('en/a', 'new', 'x'), page('en/b', 'x')], ['x', 'x']))).toMatchObject({ 'en/a': undefined, 'en/b': 'x' })
  })
})

it('gives a restored Page its place, also when the other translations had joined the group of who took it', () => {
  const pages = [page('a', 'y', 'x'), page('en/a', 'x', 'x'), page('en/b', 'y', 'y')]

  expect(groups(restoreLinks(pages, new Set(['en/a'])))).toEqual({ a: 'x', 'en/a': 'x', 'en/b': 'y' })
})
