import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { siteFile } from '../activation/siteFiles'
import { adapterVersions, findAdapterUpdates, layoutVersions } from './adapterVersions'

const gitHash = (text: string) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex')
const current = Object.fromEntries(Object.entries(adapterVersions).map(([path, versions]) => [path, versions.at(-1)!]))
const content = 'bro/astro/content.ts'
const contract = 'bro/astro/contract.ts'
const languages = 'bro/astro/languages.ts'
const menu = 'bro/astro/BroMenu.astro'
const added = ['bro/astro/BroLanguages.astro', 'bro/astro/BroAlternates.astro']
/** Adapter of a site activated before languages existed. */
const earlier = { [content]: adapterVersions[content][1], [contract]: adapterVersions[contract][1], [menu]: adapterVersions[menu][0] }
const update = (...paths: string[]) => paths.map((path) => ({ path, isCustom: false }))

it.each(Object.entries({ ...adapterVersions, ...layoutVersions }))('records the current version of %s; after a change, add its new hash at the end', (path, versions) => {
  expect(versions.at(-1)).toBe(gitHash(siteFile(path)))
})

it('updates nothing in a site with the current files', () => {
  expect(findAdapterUpdates(current, 'subpages', false)).toEqual([])
  expect(findAdapterUpdates(current, 'languages', false)).toEqual([])
})

describe('for subpages', () => {
  const oldest = { ...earlier, [content]: adapterVersions[content][0], [contract]: adapterVersions[contract][0] }

  it('updates an adapter that ignores them, with the file that the new one imports', () => {
    expect(findAdapterUpdates(oldest, 'subpages', false)).toEqual(update(content, contract, languages))
  })

  it('leaves alone an earlier version that supports them, and a menu component changed by a developer', () => {
    expect(findAdapterUpdates(earlier, 'subpages', false)).toEqual([])
    expect(findAdapterUpdates({ ...oldest, [menu]: 'custom' }, 'subpages', false)).toEqual(update(content, contract, languages))
  })

  it('reports a file changed by a developer until the site publishes them', () => {
    const custom = { ...earlier, [contract]: 'custom' }
    expect(findAdapterUpdates(custom, 'subpages', false)).toContainEqual({ path: contract, isCustom: true })
    expect(findAdapterUpdates(custom, 'subpages', true)).toEqual([])
    expect(findAdapterUpdates({ ...custom, [content]: adapterVersions[content][0] }, 'subpages', true)).toContainEqual({ path: contract, isCustom: true })
  })
})

describe('for languages', () => {
  it('updates an adapter that supports only subpages', () => {
    expect(findAdapterUpdates(earlier, 'languages', false)).toEqual(update(content, contract, languages, menu, ...added))
  })

  it('reports a menu component changed by a developer until the site uses languages', () => {
    expect(findAdapterUpdates({ ...current, [menu]: 'custom' }, 'languages', false)).toEqual([{ path: menu, isCustom: true }])
    expect(findAdapterUpdates({ ...current, [menu]: 'custom' }, 'languages', true)).toEqual([])
  })

  it('does not install components that need the current adapter beside one written by a developer', () => {
    expect(findAdapterUpdates({ ...earlier, [content]: 'custom' }, 'languages', true)).toEqual(update(contract, languages))
  })
})
