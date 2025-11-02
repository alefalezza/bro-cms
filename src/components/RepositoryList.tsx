import { Octokit } from '@octokit/rest'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  onViewReadme: (owner: string, repo: string) => void
}

export function RepositoryList({ octokit, onViewReadme }: RepositoryListProps) {
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()


  const loadRepositories = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await octokit.repos.listForAuthenticatedUser({
        sort: 'updated',
        per_page: 50,
      })

      // Filter repositories that have a README and index.html
      const reposWithReadmeAndIndex = await Promise.all(
        (data as Repository[]).map(async (repo) => {
          try {
            // Check for README
            await octokit.repos.getReadme({
              owner: repo.owner.login,
              repo: repo.name,
            })

            // Check for index.html in root
            await octokit.repos.getContent({
              owner: repo.owner.login,
              repo: repo.name,
              path: 'index.html',
            })

            await octokit.repos.getContent({
              owner: repo.owner.login,
              repo: repo.name,
              path: 'bro.config.json',
            })

            return repo
          } catch {
            return null
          }
        })
      )

      const filteredRepos = reposWithReadmeAndIndex.filter((repo): repo is Repository => repo !== null)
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
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button className="btn-secondary" onClick={() => onViewReadme(repo.owner.login, repo.name)}>
              View README
            </button>
            <button className="btn-secondary" onClick={() => navigate(`/repo/${repo.owner.login}/${repo.name}`)}>
              Browse Contents
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
