export interface GitHubUser {
  login: string
  avatar_url: string
  name: string | null
  bio: string | null
}

export interface TokenStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const githubTokenStorageKey = 'bro_github_token'
const legacyTokenStorageKey = 'github_token'

export const githubTokenCreationUrl = (() => {
  const url = new URL('https://github.com/settings/personal-access-tokens/new')
  url.searchParams.set('name', 'Bro CMS')
  url.searchParams.set('description', 'Read access for Bro-managed websites')
  url.searchParams.set('expires_in', 'none')
  url.searchParams.set('metadata', 'read')
  url.searchParams.set('contents', 'write')
  return url.toString()
})()

export function migrateLegacyToken(storage: TokenStorage): void {
  storage.removeItem(legacyTokenStorageKey)
}

export function getStoredToken(storage: TokenStorage): string | null {
  return storage.getItem(githubTokenStorageKey)
}

export function storeToken(storage: TokenStorage, token: string): void {
  storage.setItem(githubTokenStorageKey, token)
}

export function removeStoredToken(storage: TokenStorage): void {
  storage.removeItem(githubTokenStorageKey)
  storage.removeItem(legacyTokenStorageKey)
}

export async function validateGitHubToken(token: string): Promise<GitHubUser> {
  const response = await fetch('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Invalid GitHub token')
  }

  return (await response.json()) as GitHubUser
}
