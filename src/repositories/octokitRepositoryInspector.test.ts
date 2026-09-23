import type { Octokit } from '@octokit/rest'
import { describe, expect, it, vi } from 'vitest'
import { OctokitRepositoryInspector } from './octokitRepositoryInspector'

function client(getContent: ReturnType<typeof vi.fn>): Octokit {
  return {
    repos: {
      listForAuthenticatedUser: vi.fn(async () => ({ data: [{
        id: 1, name: 'site', owner: { login: 'owner' }, description: null, private: true, default_branch: 'trunk',
      }] })),
      getContent,
    },
  } as unknown as Octokit
}

describe('Octokit repository inspector', () => {
  it('reads the configured default branch through Octokit', async () => {
    const getContent = vi.fn()
      .mockResolvedValueOnce({ data: [{ name: 'bro', type: 'dir' }] })
      .mockResolvedValueOnce({ data: { type: 'file', content: btoa('{"version":"1.0.0"}') } })
    const inspector = new OctokitRepositoryInspector(client(getContent))

    const [repository] = await inspector.list()
    await expect(inspector.inspect(repository)).resolves.toMatchObject({
      rootEntries: [{ name: 'bro', type: 'directory' }], config: '{"version":"1.0.0"}',
    })
    expect(getContent).toHaveBeenCalledWith(expect.objectContaining({ ref: 'trunk' }))
  })

  it('treats an empty repository and missing configuration as absent', async () => {
    const missing = vi.fn()
      .mockRejectedValueOnce({ status: 404 })
      .mockRejectedValueOnce({ status: 404 })
    const inspector = new OctokitRepositoryInspector(client(missing))
    const [repository] = await inspector.list()
    await expect(inspector.inspect(repository)).resolves.toMatchObject({ rootEntries: [], config: null })
  })

  it('rejects a present config path that is not a file as unsupported', async () => {
    const getContent = vi.fn()
      .mockResolvedValueOnce({ data: [{ name: 'README.md', type: 'file' }] })
      .mockResolvedValueOnce({ data: { type: 'dir' } })
    const inspector = new (await import('./octokitRepositoryInspector')).OctokitRepositoryInspector(client(getContent))
    const [repository] = await inspector.list()
    const inspection = await inspector.inspect(repository)
    const { classifyRepository } = await import('./repositorySelection')
    expect(classifyRepository(inspection)).toBeNull()
  })

  it('propagates GitHub failures other than not found', async () => {
    const failing = vi.fn().mockRejectedValue({ status: 500 })
    await expect(new OctokitRepositoryInspector(client(failing)).inspect({
      id: 1, name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'trunk',
    })).rejects.toEqual({ status: 500 })
  })
})
