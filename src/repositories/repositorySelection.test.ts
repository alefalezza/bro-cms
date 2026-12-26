import { describe, expect, it } from 'vitest'
import {
  classifyRepository, listSites,
  type RepositoryInspection, type RepositoryInspector, type RepositorySummary,
} from './repositorySelection'
import { createInspector } from '../test/fakeSite'

const repository: RepositorySummary = {
  id: 1, nodeId: 'R_1', name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'trunk',
}
const empty: RepositoryInspection = { repository, writable: true, rootEntries: [], config: null, packageManifest: null, adapterInstalled: false }
const readme = { name: 'README.md', type: 'file' as const }
const src = { name: 'src', type: 'directory' as const }
const config = { content: '{"version":"1.0.0","websiteName":"Caffè","framework":"astro"}' }

function inspector(overrides: Partial<RepositoryInspector>): RepositoryInspector {
  return createInspector({ list: async () => [repository], inspectAll: async () => [empty], inspect: async () => empty, ...overrides })
}

describe('repository classification', () => {
  it.each<[string, Partial<RepositoryInspection>, object]>([
    ['a valid configuration and adapter', { rootEntries: [src], config, adapterInstalled: true }, { status: 'configured', websiteName: 'Caffè' }],
    ['a valid configuration without adapter', { rootEntries: [src], config }, { status: 'incomplete', websiteName: 'Caffè' }],
    ['no content', {}, { status: 'ready-to-initialize' }],
    ['only a README in any letter casing', { rootEntries: [{ ...readme, name: 'ReadMe.Md' }] }, { status: 'ready-to-initialize' }],
    ['an Astro configuration file', { rootEntries: [src, { name: 'astro.config.mjs', type: 'file' }] }, { status: 'adoptable' }],
    ['an Astro dependency', { rootEntries: [src], packageManifest: '{"dependencies":{"astro":"^7.0.0"}}' }, { status: 'adoptable' }],
    ['other content', { rootEntries: [readme, src], packageManifest: '{' }, { status: 'incompatible', reason: 'not-astro' }],
    ['a directory named README.md', { rootEntries: [{ ...readme, type: 'directory' }] }, { status: 'incompatible', reason: 'not-astro' }],
    ['a malformed configuration', { rootEntries: [readme], config: { content: '{' } }, { status: 'incompatible', reason: 'invalid-config' }],
    ['a configuration path that is not a file', { config: { content: null } }, { status: 'incompatible', reason: 'invalid-config' }],
    ['no write access', { writable: false }, { status: 'incompatible', reason: 'read-only' }],
  ])('classifies a repository with %s', (_scenario, content, expected) => {
    expect(classifyRepository({ ...empty, ...content })).toEqual({ ...repository, ...expected })
  })
})

describe('site listing', () => {
  it('keeps a repository GitHub could not inspect visible as unverified', async () => {
    await expect(listSites(inspector({ inspectAll: async () => [null] })))
      .resolves.toEqual([{ ...repository, status: 'unverified' }])
  })
})
