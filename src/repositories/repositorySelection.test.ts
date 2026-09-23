import { describe, expect, it } from 'vitest'
import {
  classifyRepository,
  listEligibleRepositories,
  type RepositoryInspection,
  type RepositoryInspector,
  type RepositorySummary,
} from './repositorySelection'

const repository: RepositorySummary = {
  id: 1, name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'trunk',
}
const config = '{"version":"1.0.0","websiteName":"Site","framework":"astro"}'

function inspection(rootEntries: RepositoryInspection['rootEntries'], content: string | null = null): RepositoryInspection {
  return { repository, rootEntries, config: content }
}

describe('repository selection', () => {
  it('classifies valid configuration on the default branch as configured', () => {
    expect(classifyRepository(inspection([{ name: 'bro', type: 'directory' }], config))).toMatchObject({
      status: 'configured', defaultBranch: 'trunk',
    })
  })

  it.each(['README.md', 'readme.md', 'ReadMe.Md'])('classifies a root-only %s as initializable', (name) => {
    expect(classifyRepository(inspection([{ name, type: 'file' }]))).toMatchObject({ status: 'ready-to-initialize' })
  })

  it('classifies an empty root as initializable', () => {
    expect(classifyRepository(inspection([]))).toMatchObject({ status: 'ready-to-initialize' })
  })

  it.each([
    inspection([{ name: 'README.md', type: 'file' }, { name: 'src', type: 'directory' }]),
    inspection([{ name: 'bro', type: 'directory' }], '{'),
    inspection([{ name: 'README.md', type: 'directory' }]),
  ])('excludes unsupported repository content', (value) => {
    expect(classifyRepository(value)).toBeNull()
  })

  it('does not treat an invalid present configuration as initializable', () => {
    expect(classifyRepository(inspection([{ name: 'README.md', type: 'file' }], '{'))).toBeNull()
  })

  it('omits repositories that cannot be inspected', async () => {
    const inspector: RepositoryInspector = {
      list: async () => [repository],
      inspect: async () => { throw new Error('Forbidden') },
      initialize: async () => undefined,
    }
    await expect(listEligibleRepositories(inspector)).resolves.toEqual([])
  })
})
