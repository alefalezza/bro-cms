import { describe, expect, it } from 'vitest'
import { RepositoryApplication } from './repositoryApplication'
import type { RepositoryInspector, RepositorySummary } from './repositorySelection'

const repository: RepositorySummary = {
  id: 1, name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'main',
}
const configured = '{"version":"1.0.0","websiteName":"Site","framework":"astro"}'

function app(inspector: RepositoryInspector): RepositoryApplication {
  const result = new RepositoryApplication(() => inspector)
  result.setToken('token')
  return result
}

describe('repository application API', () => {
  it('returns presentation-ready repository outcomes without provider payloads', async () => {
    const inspector: RepositoryInspector = {
      list: async () => [repository],
      inspect: async () => ({ repository, rootEntries: [{ name: 'bro', type: 'directory' }], config: configured }),
      initialize: async () => undefined,
    }

    await expect(app(inspector).listRepositories()).resolves.toEqual([{ ...repository, status: 'configured' }])
    await expect(app(inspector).select(repository)).resolves.toEqual({
      kind: 'site', repository: { ...repository, status: 'configured' },
    })
  })

  it('initializes a repository only after revalidation', async () => {
    const initialize = async () => undefined
    const inspector: RepositoryInspector = {
      list: async () => [repository],
      inspect: async () => ({ repository, rootEntries: [], config: null }),
      initialize,
    }

    await expect(app(inspector).initialize(repository)).resolves.toBeUndefined()
  })

  it('rejects initialization when repository metadata is invalid', async () => {
    const inspector: RepositoryInspector = {
      list: async () => [],
      inspect: async () => ({ repository, rootEntries: [], config: null }),
      initialize: async () => undefined,
    }
    await expect(app(inspector).initialize({ ...repository, defaultBranch: '' })).rejects.toThrow('metadata is invalid')
  })

  it('rejects initialization when the repository is no longer eligible', async () => {
    let valid = true
    const inspector: RepositoryInspector = {
      list: async () => [repository],
      inspect: async () => ({
        repository,
        rootEntries: valid ? [{ name: 'bro', type: 'directory' }] : [{ name: 'content', type: 'directory' }],
        config: valid ? configured : null,
      }),
      initialize: async () => undefined,
    }
    const application = app(inspector)

    await application.listRepositories()
    valid = false
    await expect(application.select(repository)).resolves.toEqual({ kind: 'unavailable' })
    await expect(application.initialize(repository)).rejects.toThrow('no longer eligible')
  })
})
