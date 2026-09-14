import { Octokit } from '@octokit/rest'
import styles from './RepositoryBrowser.module.css'
import { RepositoryList } from './RepositoryList'

interface RepositoryBrowserProps {
  octokit: Octokit
}

export function RepositoryBrowser({ octokit }: RepositoryBrowserProps) {
  return (
    <div className={styles.repositoryBrowser}>
      <main className={styles.sidebar}>
        <h2>Your Repositories</h2>
        <RepositoryList octokit={octokit} />
      </main>
    </div>
  )
}
