import { Octokit } from '@octokit/rest'
import { useNavigate, useParams } from 'react-router-dom'
import { FileExplorer } from '../components/FileExplorer'

interface RepositoryContentsProps {
  octokit: Octokit
}

export function RepositoryContents({ octokit }: RepositoryContentsProps) {
  const { owner, repo } = useParams<{ owner: string; repo: string }>()
  const navigate = useNavigate()

  if (!owner || !repo) {
    navigate('/')
    return null
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/')}
          className="btn-secondary"
          style={{ marginBottom: '1rem' }}
        >
          ← Back to Repositories
        </button>
        <h1 style={{ margin: 0, color: '#667eea' }}>
          {owner}/{repo}
        </h1>
      </div>
      <FileExplorer octokit={octokit} owner={owner} repo={repo} />
    </div>
  )
}
