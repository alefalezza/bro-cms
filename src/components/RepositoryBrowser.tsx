import { Octokit } from '@octokit/rest'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import styles from './RepositoryBrowser.module.css'
import { RepositoryList } from './RepositoryList'

interface RepositoryBrowserProps {
  octokit: Octokit
}

export function RepositoryBrowser({ octokit }: RepositoryBrowserProps) {
  const [readmeContent, setReadmeContent] = useState<string | null>(null)
  const [selectedRepo, setSelectedRepo] = useState<{ owner: string; repo: string } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleViewReadme = async (owner: string, repo: string) => {
    setIsLoading(true)
    setError(null)
    setReadmeContent(null)
    setSelectedRepo({ owner, repo })
    try {
      const { data } = await octokit.repos.getReadme({ owner, repo })
      // README content is base64 encoded
      const content = atob((data as any).content)
      setReadmeContent(content)
    } catch (err) {
      setError('README not found or could not be loaded.')
      setReadmeContent(null)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={styles.repositoryBrowser}>
      <aside className={styles.sidebar}>
        <h2>Your Repositories</h2>
        <RepositoryList
          octokit={octokit}
          onViewReadme={handleViewReadme}
        />
      </aside>
      <main className={styles.content}>
        {isLoading && <div className="loading">Loading README...</div>}
        {error && <div className="error-message">{error}</div>}
        {readmeContent && selectedRepo && (
          <div className={styles.readmeViewer}>
            <h2>
              {selectedRepo.owner}/{selectedRepo.repo} README
            </h2>
            <div style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}>
              <ReactMarkdown>{readmeContent}</ReactMarkdown>
            </div>
          </div>
        )}
        {!readmeContent && !isLoading && !error && (
          <div className={styles.placeholder}>
            <p>Select a repository and click "View README" to see its README file.</p>
          </div>
        )}
      </main>
    </div>
  )
}
