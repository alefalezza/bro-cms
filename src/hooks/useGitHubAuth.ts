import { useState, useEffect, useCallback } from 'react'

interface GitHubUser {
  login: string
  avatar_url: string
  name: string
  bio: string
}

export function useGitHubAuth() {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const savedToken = localStorage.getItem('github_token')
    if (savedToken) {
      setToken(savedToken)
      fetchUser(savedToken)
    }
  }, [])

  const fetchUser = async (authToken: string) => {
    try {
      const response = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      })
      if (response.ok) {
        const userData = await response.json()
        setUser(userData)
      } else {
        logout()
      }
    } catch (error) {
      console.error('Failed to fetch user:', error)
      logout()
    }
  }

  const login = useCallback(async (personalAccessToken: string) => {
    setIsLoading(true)
    try {
      const response = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${personalAccessToken}`,
        },
      })
      
      if (response.ok) {
        const userData = await response.json()
        setToken(personalAccessToken)
        setUser(userData)
        localStorage.setItem('github_token', personalAccessToken)
      } else {
        throw new Error('Invalid token')
      }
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
    localStorage.removeItem('github_token')
  }, [])

  return { token, user, login, logout, isLoading }
}
