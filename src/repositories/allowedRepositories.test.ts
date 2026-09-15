import { describe, expect, it, vi } from 'vitest'
import {
  filterEligibleRepositories,
  type BroConfigReader,
  type GitHubRepository,
} from './allowedRepositories'

const repositories: GitHubRepository[] = [
  { id: 1, name: 'configured', owner: { login: 'owner' }, description: null, private: true, size: 4 },
  { id: 2, name: 'empty', owner: { login: 'owner' }, description: null, private: true, size: 0 },
  { id: 3, name: 'unconfigured', owner: { login: 'owner' }, description: null, private: true, size: 4 },
]

describe('eligible repository filtering', () => {
  it('returns configured repositories and empty initialization candidates', async () => {
    const readConfig = vi.fn<BroConfigReader['readConfig']>(async (_owner, repository) => {
      if (repository === 'configured') return '{"site":"example"}'
      throw new Error('Not found')
    })

    await expect(filterEligibleRepositories(repositories, { readConfig })).resolves.toEqual([
      { ...repositories[0], status: 'configured' },
      { ...repositories[1], status: 'ready-to-initialize' },
    ])
    expect(readConfig).toHaveBeenCalledTimes(2)
    expect(readConfig).toHaveBeenCalledWith('owner', 'configured')
  })

  it('includes a private repository when authenticated config access succeeds', async () => {
    const readConfig = vi.fn<BroConfigReader['readConfig']>(async () => '{"site":"example"}')

    await expect(filterEligibleRepositories([repositories[0]], { readConfig })).resolves.toEqual([
      { ...repositories[0], status: 'configured' },
    ])
  })

  it('excludes non-empty repositories without valid Bro configuration', async () => {
    const readConfig = vi.fn<BroConfigReader['readConfig']>(async () => {
      throw new Error('Not found')
    })

    await expect(filterEligibleRepositories([repositories[2]], { readConfig })).resolves.toEqual([])
  })

  it('keeps an empty repository list empty', async () => {
    const readConfig = vi.fn<BroConfigReader['readConfig']>()

    await expect(filterEligibleRepositories([], { readConfig })).resolves.toEqual([])
    expect(readConfig).not.toHaveBeenCalled()
  })
})
