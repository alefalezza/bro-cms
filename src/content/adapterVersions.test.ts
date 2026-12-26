import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { siteFile } from '../activation/siteFiles'
import { adapterVersions, findAdapterUpdates } from './adapterVersions'

const gitHash = (text: string) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex')
const current = Object.fromEntries(Object.entries(adapterVersions).map(([path, versions]) => [path, versions.at(-1)!]))
const [content, contract] = Object.keys(adapterVersions)

it.each(Object.keys(adapterVersions))('records the current version of %s; after a change, add its new hash at the end', (path) => {
  expect(gitHash(siteFile(path))).toBe(current[path])
})

it('updates released versions and reports those changed by a developer', () => {
  expect(findAdapterUpdates(current)).toEqual([])
  expect(findAdapterUpdates({ [content]: adapterVersions[content][0], [contract]: 'other' }))
    .toEqual([{ path: content, isCustom: false }, { path: contract, isCustom: true }])
})
