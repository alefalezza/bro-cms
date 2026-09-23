import { useState, useEffect, useCallback } from 'react'
import {
  getStoredToken,
  migrateLegacyToken,
  clearBroBrowserDataBestEffort,
  storeToken,
  validateGitHubToken,
  type BrowserCleanupSurface,
  type GitHubUser,
} from '../auth/githubAuth'

export function useGitHubAuth(cleanupSurfaces?: BrowserCleanupSurface) {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const login = useCallback(async (personalAccessToken: string) => {
    setIsLoading(true)
    try {
      const userData = await validateGitHubToken(personalAccessToken)
      setToken(personalAccessToken)
      setUser(userData)
      storeToken(localStorage, personalAccessToken)
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    void clearBroBrowserDataBestEffort(localStorage, sessionStorage, cleanupSurfaces)
  }, [cleanupSurfaces])

  useEffect(() => {
    migrateLegacyToken(localStorage)
    const savedToken = getStoredToken(localStorage)
    if (savedToken) {
      setToken(savedToken)
      validateGitHubToken(savedToken).then(setUser).catch(logout)
    }
  }, [logout])

  return { token, user, login, logout, isLoading }
}
