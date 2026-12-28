import { describe, expect, it } from 'vitest'
import type { MenuItem } from '../../site/bro/astro/contract'
import {
  applyOperation, canApply, findItemProblems, menuItemsForPages, moveItem, trackItems, translateMenu, type DropPosition, type ItemOperation, type ItemPath,
} from './menuTree'
import { buildPageTree } from './pageTree'

const item = (label: string, ...children: MenuItem[]): MenuItem => ({ label, url: '/x/', children })
const outline = (items: MenuItem[]): string =>
  items.map(({ label, children }) => label + (children.length ? `(${outline(children)})` : '')).join(' ')
const menu = [item('A', item('B'), item('C')), item('D', item('E')), item('F')]

it('copies a menu for a language, leading to the translations with their titles', () => {
  const item = (label: string, slug: string, ...children: MenuItem[]): MenuItem => ({ label, slug, children })
  const url: MenuItem = { label: 'Sito', url: 'https://example.com', children: [], note: 'x' }
  const menu = { name: 'main', extra: 1, pageTree: [item('Chi siamo', 'chi-siamo', item('Scrivici', 'contatti'), item('Storia', 'storia')), url] }
  const titles: Record<string, string> = { 'chi-siamo': 'Chi siamo', contatti: 'Contatti', storia: 'Storia' }
  const translations: Record<string, { slug: string; title: string }> = { 'chi-siamo': { slug: 'en/about', title: 'About us' }, contatti: { slug: 'en/contact', title: 'Contact' } }

  expect(translateMenu(menu, 'en', (slug) => titles[slug], (slug) => translations[slug] ?? null)).toEqual({
    name: 'main', extra: 1, language: 'en', pageTree: [item('About us', 'en/about', item('Scrivici', 'en/contact'), item('Storia', 'storia')), url],
  })
})

describe('menu tree', () => {
  it.each<[string, ItemOperation, ItemPath, string]>([
    ['moves an item with its children up', 'up', [1], 'D(E) A(B C) F'],
    ['moves a nested item down', 'down', [0, 0], 'A(C B) D(E) F'],
    ['nests an item as last child of the preceding one', 'nest', [1], 'A(B C D(E)) F'],
    ['places an unnested item after its parent', 'unnest', [0, 0], 'A(C) B D(E) F'],
    ['deletes an item with its children', 'delete', [1], 'A(B C) F'],
  ])('%s', (_scenario, operation, path, expected) => {
    expect(outline(applyOperation(menu, path, operation))).toBe(expected)
  })

  it('locates moved and deleted items after a change, without altering them', () => {
    const { items, paths } = trackItems(menu, [[1], [1, 0], [0, 1], [0]], (current) => applyOperation(applyOperation(current, [1], 'nest'), [0, 1], 'delete'))

    expect(paths).toEqual([[0, 1], [0, 1, 0], null, [0]])
    expect(items).toEqual([item('A', item('B'), item('D', item('E'))), item('F')])
    expect(items.flatMap(Object.getOwnPropertySymbols)).toEqual([])
  })

  it.each<[ItemPath, DropPosition, ItemPath, string]>([
    [[0], 'before', [2], 'D(E) A(B C) F'],
    [[0], 'after', [2], 'D(E) F A(B C)'],
    [[0], 'inside', [1], 'D(E A(B C)) F'],
    [[0], 'before', [1, 0], 'D(A(B C) E) F'],
    [[2], 'after', [0, 0], 'A(B F C) D(E)'],
    [[0, 0], 'after', [0], 'A(C) B D(E) F'],
    [[0, 0], 'after', [0, 1], 'A(C B) D(E) F'],
    [[1, 0], 'before', [0], 'E A(B C) D F'],
  ])('moves the item at %j %s the one at %j', (from, position, target, expected) => {
    expect(outline(moveItem(menu, from, target, position))).toBe(expected)
  })

  it.each<ItemPath>([[0], [0, 1]])('does not move an item into itself or a descendant (%#)', (...target) => {
    expect(moveItem(menu, [0], target, 'inside')).toBe(menu)
  })

  it('places each chosen Page below its nearest chosen ancestor', () => {
    const tree = buildPageTree(['a', 'a/b', 'a/b/c', 'd/e'].map((slug) => ({ slug, title: slug.toUpperCase(), address: '' })))

    expect(menuItemsForPages(tree, new Set(['a', 'a/b/c', 'd/e']))).toEqual([
      { label: 'A', slug: 'a', children: [{ label: 'A/B/C', slug: 'a/b/c', children: [] }] }, { label: 'D/E', slug: 'd/e', children: [] },
    ])
  })

  it.each<[ItemOperation, ItemPath]>([['up', [0]], ['nest', [0]], ['down', [2]], ['unnest', [1]]])('does not allow %s at the limit', (operation, path) => {
    expect(canApply(menu, path, operation)).toBe(false)
  })

  it.each([
    [{ label: ' ', url: '/x/', children: [] }, ['label']], [{ label: 'A', url: 'x', children: [] }, ['destination']],
    [{ label: 'A', slug: 'missing', children: [] }, ['destination']], [{ label: 'A', slug: 'page', children: [] }, []],
  ])('finds what is missing in %j', (value, problems) => {
    expect(findItemProblems(value, new Set(['page']))).toEqual(problems)
  })
})
