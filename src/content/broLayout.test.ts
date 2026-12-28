import { expect, it } from 'vitest'
import { siteFile } from '../activation/siteFiles'
import created from '../test/releasedLayouts/new-1.astro?raw'
import plain from '../test/releasedLayouts/plain-1.astro?raw'
import wrapped from '../test/releasedLayouts/wrapped-1.astro?raw'
import { describeLayout } from './broLayout'

const wrap = (text: string, path: string) => text.replace("'__SITE_LAYOUT__'", () => JSON.stringify(path))

it.each<[string, string, string]>([
  ['of a new site', created, siteFile('new/layout.astro')],
  ['without a layout of the project', plain, siteFile('src/layouts/plain.astro')],
  ['around a layout of the project', wrap(wrapped, './Base.astro'), wrap(siteFile('src/layouts/wrapped.astro'), './Base.astro')],
  ['around a layout with an unusual name', wrap(wrapped, './a/$& "b".astro'), wrap(siteFile('src/layouts/wrapped.astro'), './a/$& "b".astro')],
])('replaces the released layout %s with its current version', async (_scenario, installed, current) => {
  expect(await describeLayout(installed)).toMatchObject({ state: 'outdated', update: current })
  expect(await describeLayout(current)).toMatchObject({ state: 'ready', update: null })
})

it.each<[string, string | null]>([
  ['with one more space', `${created} `], ['with another title in the wrapped layout', wrap(wrapped, './Base.astro').replace('page.title', "'x'")], ['that is missing', null],
])('never replaces a layout %s', async (_scenario, installed) => {
  expect(await describeLayout(installed)).toMatchObject({ state: 'custom', update: null })
})

it('asks nothing more when a developer has added the language links', async () => {
  expect((await describeLayout('<header><BroLanguages page={page} /></header>')).state).toBe('ready')
})
