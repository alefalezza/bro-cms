import { useCallback, useEffect, useState } from 'react'
import {
  clearBroBrowserDataBestEffort,
  getStoredToken,
  migrateLegacyToken,
  removeStoredToken,
  storeToken,
  validateGitHubToken,
  type BrowserCleanupSurface,
  type GitHubUser,
} from '../auth/githubAuth'
import { CmsError } from '../cmsError'

export function useGitHubAuth(cleanupSurfaces?: BrowserCleanupSurface) {
  const [token, setToken] = useState<string | null>(() => getStoredToken(localStorage))
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)

  const login = useCallback(async (personalAccessToken: string, signal: AbortSignal) => {
    const userData = await validateGitHubToken(personalAccessToken)
    // The User abandoned the connection meanwhile.
    if (signal.aborted) return
    storeToken(localStorage, personalAccessToken)
    setSessionExpired(false)
    setUser(userData)
    setToken(personalAccessToken)
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    void clearBroBrowserDataBestEffort(localStorage, sessionStorage, cleanupSurfaces)
  }, [cleanupSurfaces])

  const expireSession = useCallback(() => {
    // Unlike logout, keep the drafts: the User did not choose to leave.
    setSessionExpired(true)
    setToken(null)
    setUser(null)
    removeStoredToken(localStorage)
  }, [])

  useEffect(() => { migrateLegacyToken(localStorage) }, [])

  useEffect(() => {
    if (!token || user) return
    let current = true
    validateGitHubToken(token).then(
      (userData) => { if (current) setUser(userData) },
      (error) => {
        // Only a rejected credential ends the session: GitHub never shows a token again,
        // so a temporary failure must not discard it.
        if (current && error instanceof CmsError && error.code === 'unauthorized') expireSession()
      },
    )
    return () => { current = false }
  }, [token, user, expireSession])

  return { token, user, login, logout, expireSession, sessionExpired }
}
