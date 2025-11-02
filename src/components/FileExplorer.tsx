import { Octokit } from '@octokit/rest'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './FileExplorer.module.css'

interface FileItem {
  name: string
  path: string
  type: 'file' | 'dir'
  size?: number
  sha: string
}

interface FileExplorerProps {
  octokit: Octokit
  owner: string
  repo: string
}

export function FileExplorer({ octokit, owner, repo }: FileExplorerProps) {
  const [currentPath, setCurrentPath] = useState('')
  const [items, setItems] = useState<FileItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pathHistory, setPathHistory] = useState<string[]>([''])
  const navigate = useNavigate()

  useEffect(() => {
    loadContents(currentPath)
  }, [owner, repo, currentPath])

  const loadContents = async (path: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await octokit.repos.getContent({
        owner,
        repo,
        path,
      })

      if (Array.isArray(data)) {
        const sortedData = [...data].sort((a, b) => {
          if (a.type === 'dir' && b.type !== 'dir') return -1
          if (a.type !== 'dir' && b.type === 'dir') return 1
          return a.name.localeCompare(b.name)
        })
        setItems(sortedData as FileItem[])
      } else {
        setItems([data as FileItem])
      }
    } catch (err) {
      setError('Failed to load contents')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleItemClick = (item: FileItem) => {
    if (item.type === 'dir') {
      setCurrentPath(item.path)
      setPathHistory([...pathHistory, item.path])
    } else if (item.type === 'file' && item.name.toLowerCase().endsWith('.html')) {
      // Navigate to HTML editor
      const encodedPath = encodeURIComponent(item.path)
      navigate(`/edit/${owner}/${repo}/${encodedPath}`)
    }
  }

  const handleBack = () => {
    if (pathHistory.length > 1) {
      const newHistory = [...pathHistory]
      newHistory.pop()
      const previousPath = newHistory[newHistory.length - 1]
      setPathHistory(newHistory)
      setCurrentPath(previousPath)
    }
  }

  const isHtmlFile = (name: string) => name.toLowerCase().endsWith('.html')

  const getFileIcon = (type: string, name: string) => {
    if (type === 'dir') return '📁'
    const ext = name.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return '📜'
      case 'json':
        return '📋'
      case 'md':
        return '📝'
      case 'css':
      case 'scss':
        return '🎨'
      case 'html':
        return '🌐'
      default:
        return '📄'
    }
  }

  const formatSize = (bytes?: number) => {
    if (!bytes) return ''
    const kb = bytes / 1024
    if (kb < 1) return `${bytes} B`
    if (kb < 1024) return `${kb.toFixed(1)} KB`
    return `${(kb / 1024).toFixed(1)} MB`
  }

  return (
    <div className={styles.fileExplorer}>
      <div className={styles.explorerHeader}>
        <h2>
          {owner}/{repo}
        </h2>
        <div className={styles.breadcrumb}>
          {pathHistory.length > 1 && (
            <button onClick={handleBack} className="btn-secondary">
              ← Back
            </button>
          )}
          <span className={styles.currentPath}>
            {currentPath || '/ (root)'}
          </span>
        </div>
      </div>

      {isLoading && <div className="loading">Loading...</div>}
      {error && <div className="error-message">{error}</div>}

      {!isLoading && !error && (
        <div className={styles.fileList}>
          {items.map((item) => (
            <div
              key={item.path}
              className={item.type === 'dir' || isHtmlFile(item.name) ? `${styles.fileItem} ${styles.clickable}` : styles.fileItem}
              onClick={() => (item.type === 'dir' || isHtmlFile(item.name)) && handleItemClick(item)}
              style={{ cursor: item.type === 'dir' || isHtmlFile(item.name) ? 'pointer' : 'default' }}
            >
              <span className={styles.fileIcon}>{getFileIcon(item.type, item.name)}</span>
              <span className={styles.fileName}>{item.name}</span>
              {item.type === 'file' && (
                <span className={styles.fileSize}>{formatSize(item.size)}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
