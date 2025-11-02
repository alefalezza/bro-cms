import { Octokit } from '@octokit/rest'
import type { Editor } from 'grapesjs'
import grapesjs from 'grapesjs'
import blocksBasic from 'grapesjs-blocks-basic'
import presetWebpage from 'grapesjs-preset-webpage'
import 'grapesjs/dist/css/grapes.min.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import '../grapesjs-light-theme.css'

interface HtmlEditorProps {
  octokit: Octokit
}

export function HtmlEditor({ octokit }: HtmlEditorProps) {
  const { owner, repo, path } = useParams<{ owner: string; repo: string; path: string }>()
  const navigate = useNavigate()
  const editorRef = useRef<HTMLDivElement>(null)
  const editorInstanceRef = useRef<Editor | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [htmlContent, setHtmlContent] = useState<string>('')

  useEffect(() => {
    if (!owner || !repo || !path) {
      navigate('/')
      return
    }

    const loadHtmlFile = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const decodedPath = decodeURIComponent(path)
        const { data } = await octokit.repos.getContent({
          owner,
          repo,
          path: decodedPath,
        })

        if (!Array.isArray(data) && data.type === 'file') {
          const content = atob(data.content)
          setHtmlContent(content)
        } else {
          setError('File not found or is not a valid HTML file')
        }
      } catch (err) {
        setError('Failed to load HTML file')
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    loadHtmlFile()
  }, [owner, repo, path, octokit, navigate])

  const handleSave = useCallback(async () => {
    const editor = editorInstanceRef.current
    if (!editor || !owner || !repo || !path) return

    const html = editor.getHtml()
    const css = editor.getCss()
    const fullHtml = `<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <style>${css}</style>\n</head>\n<body>\n  ${html}\n</body>\n</html>`

    try {
      const filePath = decodeURIComponent(path)
      const { data } = await octokit.repos.getContent({ owner, repo, path: filePath })
      if (Array.isArray(data) || data.type !== 'file') {
        throw new Error('Target path is not a file')
      }
      const sha = data.sha
      const base64Content = btoa(unescape(encodeURIComponent(fullHtml)))
      await octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path: filePath,
        message: `chore: update ${filePath} via editor`,
        content: base64Content,
        sha,
      })
      alert('File saved successfully to GitHub!')
    } catch (e) {
      console.error(e)
      alert('Failed to save file.')
    }
  }, [owner, repo, path, octokit])

  // Initialize GrapesJS once after content loads
  useEffect(() => {
    if (!isLoading && htmlContent && editorRef.current && !editorInstanceRef.current) {
      const grapesEditor = grapesjs.init({
        container: editorRef.current,
        height: '100%',
        width: 'auto',
        storageManager: false,
        components: htmlContent,
        style: '',
        canvas: {
          styles: [],
          scripts: [],
        },
        plugins: [blocksBasic, presetWebpage],
        pluginsOpts: {
          blocksBasic: {},
          presetWebpage: {
            modalImportTitle: 'Import HTML/CSS',
            modalImportLabel: '<div style="margin-bottom:8px">Paste your HTML/CSS</div>',
          },
        },
      })

      // Panels & Commands
      const pn = grapesEditor.Panels
      const actionsEl = document.createElement('div')
      actionsEl.className = 'gjs-basic-actions'
      actionsEl.id = 'gjs-basic-actions'
      // Append custom panel container to editor wrapper
      const wrapper = grapesEditor.getWrapper()
      // Minimal typing to access view.el safely
      type WrapperWithView = { view?: { el?: HTMLElement } }
      const wrapperView = (wrapper as unknown as WrapperWithView).view
      if (wrapperView && wrapperView.el && wrapperView.el.parentElement) {
        wrapperView.el.parentElement.appendChild(actionsEl)
      }
      // Use selector string as el per TS typings (expects string)
      pn.addPanel({ id: 'basic-actions', el: '#gjs-basic-actions' })
      pn.addButton('basic-actions', [{
        id: 'undo',
        className: 'gjs-pn-btn',
        label: 'Undo',
        command: 'core:undo'
      }, {
        id: 'redo',
        className: 'gjs-pn-btn',
        label: 'Redo',
        command: 'core:redo'
      }, {
        id: 'preview',
        className: 'gjs-pn-btn',
        label: 'Preview',
        command: 'core:preview'
      }])

      // Removed internal save button/command; saving handled solely by app-level "Save Changes" button.

      editorInstanceRef.current = grapesEditor

      console.log('GrapesJS editor initialized with HTML content', htmlContent)

    }
  }, [isLoading, htmlContent, handleSave])

  // Destroy editor on unmount only
  useEffect(() => {
    return () => {
      if (editorInstanceRef.current) {
        try {
          editorInstanceRef.current.destroy()
        } catch (e) {
          console.warn('Failed to destroy GrapesJS editor on unmount', e)
        }
      }
    }
  }, [])


  if (!owner || !repo || !path) {
    return null
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--color-bg)' }}>
      <div
        style={{
          padding: '0.75rem 1rem',
          background: 'var(--color-surface)',
          color: 'var(--color-text)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}
      >
        <div>
          <button
            onClick={() => navigate(`/repo/${owner}/${repo}`)}
            className="btn-secondary"
            style={{ marginRight: '1rem' }}
          >
            ← Back
          </button>
          <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
            <span style={{ color: 'var(--color-text)' }}>{owner}/{repo}</span> – {decodeURIComponent(path)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          <button onClick={handleSave} className="btn-primary" style={{ width: 'auto' }}>
            Save Changes
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="loading" style={{ margin: '2rem' }}>Loading HTML file...</div>
      )}

      {error && (
        <div className="error-message" style={{ margin: '2rem' }}>{error}</div>
      )}

      {!isLoading && !error && (
        <div ref={editorRef} style={{ flex: 1, overflow: 'hidden' }} />
      )}
    </div>
  )
}
