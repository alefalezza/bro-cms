import { describe, expect, it, vi } from 'vitest'
import {
  getStoredToken,
  githubTokenCreationUrl,
  githubTokenStorageKey,
  migrateLegacyToken,
  removeStoredToken,
  storeToken,
  validateGitHubToken,
  type GitHubUser,
  type TokenStorage,
} from './githubAuth'

function createStorage(initial: Record<string, string> = {}): TokenStorage & { values: Record<string, string> } {
  const values = { ...initial }
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => { values[key] = value },
    removeItem: (key) => { delete values[key] },
  }
}

describe('GitHub authentication', () => {
  it('builds a prefilled non-expiring fine-grained token URL', () => {
    const url = new URL(githubTokenCreationUrl)

    expect(url.origin + url.pathname).toBe('https://github.com/settings/personal-access-tokens/new')
    expect(url.searchParams.get('name')).toBe('Bro CMS')
    expect(url.searchParams.get('expires_in')).toBe('none')
    expect(url.searchParams.get('metadata')).toBe('read')
    expect(url.searchParams.get('contents')).toBe('write')
  })

  it('persists and removes the authenticated token including legacy storage', () => {
    const storage = createStorage({ github_token: 'legacy' })

    migrateLegacyToken(storage)
    storeToken(storage, 'current')
    expect(getStoredToken(storage)).toBe('current')

    removeStoredToken(storage)
    expect(storage.values).toEqual({})
    expect(githubTokenStorageKey).toBe('bro_github_token')
  })

  it('returns typed user data for a valid token', async () => {
    const user: GitHubUser = { login: 'owner', avatar_url: 'avatar', name: null, bio: null }
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(user), { status: 200 }),
    )

    await expect(validateGitHubToken('token')).resolves.toEqual(user)
    expect(fetchMock).toHaveBeenCalledWith('https://api.github.com/user', {
      headers: { Authorization: 'Bearer token' },
    })
    fetchMock.mockRestore()
  })

  it('rejects invalid tokens without accepting the credential', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 401 }))

    await expect(validateGitHubToken('invalid')).rejects.toThrow('Invalid GitHub token')
    fetchMock.mockRestore()
  })
})
