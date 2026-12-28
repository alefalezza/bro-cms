import { describe, expect, it, vi } from 'vitest'
import {
  clearBroBrowserData,
  clearBroBrowserDataBestEffort,
  getStoredToken,
  githubTokenCreationUrl,
  githubTokenStorageKey,
  migrateLegacyToken,
  removeStoredToken,
  storeToken,
  validateGitHubToken,
  type GitHubAuthClient,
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
    get length() { return Object.keys(values).length },
    key: (index) => Object.keys(values)[index] ?? null,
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
    expect(url.searchParams.get('workflows')).toBe('write')
    expect(url.searchParams.get('actions')).toBe('write')
    expect(url.searchParams.get('secrets')).toBe('write')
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

  it('clears Bro browser records without removing unrelated records', () => {
    const storage = createStorage({ bro_pending: 'draft', unrelated: 'keep', github_token: 'legacy' })

    clearBroBrowserData(storage)

    expect(storage.values).toEqual({ unrelated: 'keep' })
  })

  it('cleans Bro-owned browser surfaces without clearing unrelated data', async () => {
    const local = createStorage({ bro_token: 'token', keep: 'local' })
    const session = createStorage({ bro_overlay: 'draft', keep: 'session' })
    const deletedDatabases: string[] = []
    const deletedCaches: string[] = []
    const worker = { clear: vi.fn(async () => undefined) }

    await clearBroBrowserDataBestEffort(local, session, {
      databases: {
        enumerate: async () => ['bro_workspace', 'other-db'],
        deleteDatabase: async (name) => { deletedDatabases.push(name) },
      },
      caches: {
        // The second is the offline copy of Bro, which has no data of the User.
        keys: async () => ['bro_cache', 'bro-app-precache-v2-https://example.com/', 'other-cache'],
        delete: async (name) => { deletedCaches.push(name); return true },
      },
      worker,
    })

    expect(local.values).toEqual({ keep: 'local' })
    expect(session.values).toEqual({ keep: 'session' })
    expect(deletedDatabases).toEqual(['bro_workspace'])
    expect(deletedCaches).toEqual(['bro_cache'])
    expect(worker.clear).toHaveBeenCalledOnce()
  })

  it('continues logout cleanup when one browser surface fails', async () => {
    const local = createStorage({ bro_token: 'token' })
    const session = createStorage({ bro_overlay: 'draft' })
    const worker = { clear: vi.fn(async () => undefined) }

    await expect(clearBroBrowserDataBestEffort(local, session, {
      databases: { enumerate: async () => { throw new Error('unsupported') }, deleteDatabase: async () => undefined },
      caches: { keys: async () => ['bro-cache'], delete: async () => true },
      worker,
    })).resolves.toBeUndefined()
    expect(worker.clear).toHaveBeenCalledOnce()
  })

  it('returns typed user data for a valid token', async () => {
    const user: GitHubUser = { login: 'owner', avatar_url: 'avatar', name: null, bio: null }
    const client: GitHubAuthClient = { users: { getAuthenticated: vi.fn(async () => ({ data: user })) } }

    await expect(validateGitHubToken('token', client)).resolves.toEqual(user)
    expect(client.users.getAuthenticated).toHaveBeenCalledOnce()
  })

  it.each([
    ['a rejected credential', 401, 'unauthorized'],
    ['an unreachable GitHub', 500, 'unavailable'],
  ])('distinguishes %s when validation fails', async (_scenario, status, code) => {
    const client: GitHubAuthClient = { users: { getAuthenticated: async () => { throw { status } } } }

    await expect(validateGitHubToken('token', client)).rejects.toMatchObject({ code })
  })
})
