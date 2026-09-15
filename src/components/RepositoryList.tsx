import { Octokit } from '@octokit/rest'
import { useCallback, useEffect, useState } from 'react'
import {
  filterEligibleRepositories,
  type EligibleRepository,
  type GitHubRepository,
} from '../repositories/allowedRepositories'
import styles from './RepositoryList.module.css'

interface RepositoryListProps {
  octokit: Octokit
}

export function RepositoryList({ octokit }: RepositoryListProps) {
  const [repositories, setRepositories] = useState<EligibleRepository[]>([])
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

      const repositories = data as GitHubRepository[]
      setRepositories(await filterEligibleRepositories(repositories, {
        async readConfig(owner, repository) {
          const { data } = await octokit.repos.getContent({
            owner,
            repo: repository,
            path: 'bro/config.json',
          })

          if (Array.isArray(data) || data.type !== 'file') {
            throw new Error('Bro configuration is not a file')
          }

          return atob(data.content)
        },
      }))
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
          {repo.status === 'ready-to-initialize' && (
            <span className={styles.badge}>Ready to initialize</span>
          )}
        </div>
      ))}
    </div>
  )
}
