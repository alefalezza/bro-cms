import { Octokit } from '@octokit/rest'
import { toCmsError } from '../cmsError'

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
  key?(index: number): string | null
  length?: number
}

export interface BrowserCleanupSurface {
  databases?: { enumerate?(): Promise<string[]>; deleteDatabase(name: string): Promise<void> }
  caches?: { keys(): Promise<string[]>; delete(name: string): Promise<boolean> }
  worker?: { clear(): Promise<void> }
}

export const githubTokenStorageKey = 'bro_github_token'
const legacyTokenStorageKey = 'github_token'

export const githubTokenCreationUrl = (() => {
  const url = new URL('https://github.com/settings/personal-access-tokens/new')
  url.searchParams.set('name', 'Bro CMS')
  url.searchParams.set('description', 'Edits and publishes websites managed with Bro CMS')
  url.searchParams.set('expires_in', 'none')
  url.searchParams.set('metadata', 'read')
  url.searchParams.set('contents', 'write')
  // Workflows lets Bro commit files under .github/workflows; Actions lets it run and monitor them.
  url.searchParams.set('workflows', 'write')
  url.searchParams.set('actions', 'write')
  // Secrets keep the credentials of an FTP server.
  url.searchParams.set('secrets', 'write')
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
  clearBroBrowserData(storage)
}

export function clearBroBrowserData(storage: TokenStorage): void {
  const keys = storage.length === undefined || !storage.key
    ? [githubTokenStorageKey, legacyTokenStorageKey]
    : Array.from({ length: storage.length }, (_, index) => storage.key!(index)).filter(
      (key): key is string => key?.startsWith('bro_') ?? false,
    ).concat(legacyTokenStorageKey)
  keys.forEach((key) => storage.removeItem(key))
}

/** Data that the browser keeps only for this tab. */
export function clearTabData(): void {
  try { clearBroBrowserData(sessionStorage) } catch { /* The browser can block the storage. */ }
}

function browserCleanupSurfaces(): BrowserCleanupSurface {
  const indexedDb = typeof globalThis.indexedDB !== 'undefined' ? globalThis.indexedDB : undefined
  const cacheStorage = typeof globalThis.caches !== 'undefined' ? globalThis.caches : undefined
  return {
    databases: indexedDb?.databases
      ? { enumerate: () => indexedDb.databases().then((databases) => databases.flatMap((database) => database.name ? [database.name] : [])), deleteDatabase: (name) => new Promise<void>((resolve, reject) => {
        const request = indexedDb.deleteDatabase(name)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
        request.onblocked = () => resolve()
      }) }
      : undefined,
    caches: cacheStorage
      ? { keys: () => cacheStorage.keys(), delete: (name) => cacheStorage.delete(name) }
      : undefined,
  }
}

export async function clearBroBrowserDataBestEffort(
  localStorage: TokenStorage,
  sessionStorage: TokenStorage,
  surfaces: BrowserCleanupSurface = browserCleanupSurfaces(),
): Promise<void> {
  try { clearBroBrowserData(localStorage) } catch { /* best effort */ }
  try { clearBroBrowserData(sessionStorage) } catch { /* best effort */ }
  try {
    const names = surfaces.databases?.enumerate ? await surfaces.databases.enumerate() : []
    await Promise.all(names.filter((name) => name.startsWith('bro_')).map((name) => surfaces.databases!.deleteDatabase(name)))
  } catch { /* best effort */ }
  try {
    const names = await surfaces.caches?.keys() ?? []
    await Promise.all(names.filter((name) => name.startsWith('bro_')).map((name) => surfaces.caches!.delete(name)))
  } catch { /* best effort */ }
  try { await surfaces.worker?.clear() } catch { /* best effort */ }
}

export interface GitHubAuthClient {
  users: { getAuthenticated(): Promise<{ data: GitHubUser }> }
}

export async function validateGitHubToken(
  token: string,
  client: GitHubAuthClient = new Octokit({ auth: token }),
): Promise<GitHubUser> {
  try {
    return (await client.users.getAuthenticated()).data
  } catch (error) {
    throw toCmsError(error)
  }
}
