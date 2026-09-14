import { describe, expect, it, vi } from 'vitest'
import { filterEligibleRepositories, type GitHubRepository } from './allowedRepositories'

const repositories: GitHubRepository[] = [
  { id: 1, name: 'configured', owner: { login: 'owner' }, description: null, private: true, size: 4 },
  { id: 2, name: 'empty', owner: { login: 'owner' }, description: null, private: true, size: 0 },
  { id: 3, name: 'legacy-only', owner: { login: 'owner' }, description: null, private: true, size: 4 },
  { id: 4, name: 'unconfigured', owner: { login: 'owner' }, description: null, private: true, size: 4 },
]

describe('eligible repository filtering', () => {
  it('returns configured repositories and empty initialization candidates', async () => {
    const fetchConfig = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      return url.includes('/configured/')
        ? new Response('{"site":"example"}', { status: 200 })
        : new Response(null, { status: 404 })
    })

    await expect(filterEligibleRepositories(repositories, fetchConfig)).resolves.toEqual([
      { ...repositories[0], status: 'configured' },
      { ...repositories[1], status: 'ready-to-initialize' },
    ])
    expect(fetchConfig).toHaveBeenCalledTimes(3)
    expect(fetchConfig).toHaveBeenCalledWith(
      'https://raw.githubusercontent.com/owner/configured/HEAD/bro/config.json',
    )
  })

  it('excludes a non-empty repository with only legacy root configuration', async () => {
    const fetchConfig = vi.fn<typeof fetch>(async () => new Response(null, { status: 404 }))

    await expect(filterEligibleRepositories([repositories[2]], fetchConfig)).resolves.toEqual([])
    expect(fetchConfig).toHaveBeenCalledWith(
      'https://raw.githubusercontent.com/owner/legacy-only/HEAD/bro/config.json',
    )
  })

  it('excludes non-empty repositories without valid Bro configuration', async () => {
    const fetchConfig = vi.fn<typeof fetch>(async () => new Response(null, { status: 404 }))

    await expect(filterEligibleRepositories([repositories[3]], fetchConfig)).resolves.toEqual([])
  })

  it('keeps an empty repository list empty', async () => {
    const fetchConfig = vi.fn<typeof fetch>()

    await expect(filterEligibleRepositories([], fetchConfig)).resolves.toEqual([])
    expect(fetchConfig).not.toHaveBeenCalled()
  })
})
