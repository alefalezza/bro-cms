import { useNavigate } from 'react-router-dom'
import type { CmsClient } from '../worker/cmsClient'
import styles from './RepositoryBrowser.module.css'
import { RepositoryList } from './RepositoryList'

interface RepositoryBrowserProps {
  api: CmsClient
  token: string
}

export function RepositoryBrowser({ api, token }: RepositoryBrowserProps) {
  const navigate = useNavigate()

  return (
    <div className={styles.repositoryBrowser}>
      <main className={styles.sidebar}>
        <h2>Your Repositories</h2>
        <RepositoryList
          api={api}
          token={token}
          onSiteSelected={(repository) => navigate(`/sites/${repository.owner}/${repository.name}`)}
          onSetupSelected={(repository) => navigate(`/setup/${repository.owner}/${repository.name}`, { state: { repository } })}
        />
      </main>
    </div>
  )
}
