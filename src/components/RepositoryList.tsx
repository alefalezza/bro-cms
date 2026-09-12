import { Octokit } from '@octokit/rest'
import { useCallback, useEffect, useState } from 'react'
import styles from './RepositoryList.module.css'

interface Repository {
  id: number
  name: string
  full_name: string
  owner: {
    login: string
  }
  description: string | null
  private: boolean
}

interface RepositoryListProps {
  octokit: Octokit
}

export function RepositoryList({ octokit }: RepositoryListProps) {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadRepositories = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await octokit.repos.listForAuthenticatedUser({
        sort: 'updated',
        per_page: 50,
      })

      const allowedRepositories = await Promise.all(
        (data as Repository[]).map(async (repo) => {
          // try {
          //   const response = await fetch(
          //     `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/HEAD/bro.config.json`,
          //   )

          //   if (!response.ok) return null
          //   JSON.parse(await response.text())

          //   return repo
          // } catch {
          //   return null
          // }
          return true; // temporary list all repositories
        })
      )

      const filteredRepos = allowedRepositories.filter((repo): repo is Repository => repo !== null)
      setRepositories(filteredRepos)
    } catch (err) {
      setError('Failed to load repositories')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [octokit])

  useEffect(() => {
    loadRepositories()
  }, [loadRepositories, octokit])

  if (isLoading) {
    return <div className="loading">Loading repositories...</div>
  }

  if (error) {
    return <div className="error-message">{error}</div>
  }

  return (
    <div className={styles.repositoryList}>
      {repositories.map((repo) => (
          <div key={repo.id} className={styles.repoItem}>
            <div className={styles.repoName}>{repo.name}</div>
            {repo.description && (
              <div className={styles.repoDescription}>{repo.description}</div>
            )}
            {repo.private && <span className={styles.badge}>Private</span>}
          </div>
      ))}
    </div>
  )
}
