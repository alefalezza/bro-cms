import { useCallback, useEffect, useState } from 'react'
import type { EligibleRepository } from '../repositories/repositorySelection'
import type { CmsClient } from '../worker/cmsClient'
import { EmptyRepositoryState } from './EmptyRepositoryState'
import styles from './RepositoryList.module.css'

interface RepositoryListProps {
  api: CmsClient
  token: string
  onSiteSelected(repository: EligibleRepository): void
  onSetupSelected(repository: EligibleRepository): void
}

export function RepositoryList({ api, token, onSiteSelected, onSetupSelected }: RepositoryListProps) {
  const [repositories, setRepositories] = useState<EligibleRepository[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadRepositories = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      await api.setToken(token)
      setRepositories(await api.listRepositories())
    } catch (err) {
      setError('Failed to load repositories')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [api, token])

  useEffect(() => {
    loadRepositories()
  }, [loadRepositories])

  const select = async (repository: EligibleRepository) => {
    const outcome = await api.select(repository)
    if (outcome.kind === 'site') onSiteSelected(outcome.repository)
    if (outcome.kind === 'setup') onSetupSelected(outcome.repository)
  }

  if (isLoading) return <div className="loading">Loading repositories...</div>
  if (error) return (
    <div className="error-message">
      <p>{error}</p>
      <button type="button" onClick={loadRepositories}>Retry</button>
    </div>
  )
  if (repositories.length === 0) return <EmptyRepositoryState />

  return (
    <div className={styles.repositoryList}>
      {repositories.map((repo) => (
        <button key={repo.id} className={styles.repoItem} onClick={() => select(repo)}>
          <div className={styles.repoName}>{repo.name}</div>
          {repo.description && <div className={styles.repoDescription}>{repo.description}</div>}
          {repo.private && <span className={styles.badge}>Private</span>}
          {repo.status === 'ready-to-initialize' && <span className={styles.badge}>Ready to initialize</span>}
        </button>
      ))}
    </div>
  )
}
