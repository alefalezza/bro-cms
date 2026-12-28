import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { ContentView } from '../../content/contentView'
import type { CmsClient } from '../../worker/cmsClient'
import { ErrorMessage } from '../ErrorMessage'
import { Loader } from '../Loader'
import { ContentContext, menusPath, pagePath, redirectsPath, type ContentSession, type SaveAction, type UnsavedEdit } from './contentContext'
import { Languages } from './Languages'
import { MenuEditor } from './MenuEditor'
import { PageEditor } from './PageEditor'
import { PageList } from './PageList'
import { Publishing } from './Publishing'
import { Redirects } from './Redirects'
import { ScreenErrorBoundary } from './ScreenErrorBoundary'

function savedPath(action: SaveAction): string {
  switch (action.type) {
    case 'save-page': return pagePath(action.slug)
    case 'save-menus': return menusPath
    case 'save-redirects': return redirectsPath
  }
}

interface ContentAreaProps { api: CmsClient; owner: string; name: string }

export function ContentArea({ api, owner, name }: ContentAreaProps) {
  const [view, setView] = useState<ContentView | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [unsaved, setUnsaved] = useState<Record<string, UnsavedEdit>>({})
  const [locks, setLocks] = useState(0)
  const [publishedAt, setPublishedAt] = useState<number | null>(null)
  const [collapsedPages, setCollapsedPages] = useState<ReadonlySet<string>>(new Set())
  const { pathname } = useLocation()
  const baseUrl = `/sites/${owner}/${name}`

  const run = useCallback<ContentSession['run']>(async (action) => {
    setLocks((count) => count + 1)
    try {
      const next = await api.content(owner, name, action)
      setView(next)
      if (action.type === 'publish' || action.type === 'change-destination' || action.type === 'change-languages') setPublishedAt(Date.now())
      // These actions replace the file, so an edit that could not be saved no longer applies.
      const replaced = action.type === 'discard' ? action.path
        : action.type === 'delete-page' || action.type === 'move-page' ? pagePath(action.slug) : null
      if (replaced) setUnsaved(({ [replaced]: _replaced, ...others }) => others)
      return next
    } finally {
      setLocks((count) => count - 1)
    }
  }, [api, owner, name])

  const save = useCallback((action: SaveAction) => {
    const path = savedPath(action)
    setUnsaved((edits) => ({ ...edits, [path]: { action, pending: (edits[path]?.pending ?? 0) + 1, error: null } }))
    const settle = (failure: unknown) => setUnsaved((edits) => {
      const { [path]: edit, ...others } = edits
      if (!edit) return edits
      const pending = edit.pending - 1
      // Every save contains the whole file, so only the last result matters.
      return pending === 0 && failure === null ? others : { ...others, [path]: { ...edit, pending, error: failure } }
    })
    api.content(owner, name, action).then((next) => { setView(next); settle(null) }, settle)
  }, [api, owner, name])

  const togglePage = useCallback((slug: string) => setCollapsedPages((slugs) => {
    const next = new Set(slugs)
    if (!next.delete(slug)) next.add(slug)
    return next
  }), [])

  const open = useCallback(() => {
    setError(null)
    run({ type: 'open' }).catch(setError)
  }, [run])

  useEffect(open, [open])

  const hasUnsaved = Object.keys(unsaved).length > 0
  useEffect(() => {
    if (!hasUnsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsaved])

  const session = useMemo<ContentSession | null>(
    () => view && { api, owner, name, baseUrl, view, run, isLocked: locks > 0, save, unsaved, collapsedPages, togglePage, publishedAt },
    [api, owner, name, baseUrl, view, run, locks, save, unsaved, collapsedPages, togglePage, publishedAt],
  )

  if (!session) {
    return error === null ? <Loader>Caricamento dei contenuti...</Loader> : <ErrorMessage error={error} onRetry={open} />
  }

  const { changes, menuProblems, redirectProblems } = session.view
  const failed = Object.values(unsaved).filter((edit) => edit.pending === 0 && edit.error !== null)
  return (
    <ContentContext value={session}>
      <div className="site-layout">
        <nav className="site-nav" aria-label="Gestione del sito">
          <NavLink to={`${baseUrl}/pages`}>Pagine</NavLink>
          <NavLink to={`${baseUrl}/menus`}>
            Menu{menuProblems > 0 && <span className="badge badge-problem" aria-label={`${menuProblems} da correggere`}>{menuProblems}</span>}
          </NavLink>
          <NavLink to={`${baseUrl}/redirects`}>
            Redirect{redirectProblems > 0 && <span className="badge badge-problem" aria-label={`${redirectProblems} da correggere`}>{redirectProblems}</span>}
          </NavLink>
          <NavLink to={`${baseUrl}/languages`}>
            Lingue{session.view.languages === 'invalid' && <span className="badge badge-problem" aria-label="Da correggere">!</span>}
          </NavLink>
          <NavLink to={`${baseUrl}/publishing`}>
            Pubblicazione{changes.length > 0 && <span className="badge badge-changes" aria-label={`${changes.length} da pubblicare`}>{changes.length}</span>}
          </NavLink>
        </nav>
        <div className="site-content">
          {failed.length > 0 && <ErrorMessage error={failed[0].error} onRetry={() => failed.forEach(({ action }) => save(action))} />}
          {/* A new address gives the screen another chance. */}
          <ScreenErrorBoundary key={pathname}>
            <Routes>
              <Route path="pages" element={<PageList />} />
              <Route path="pages/*" element={<PageEditor />} />
              <Route path="menus" element={<MenuEditor />} />
              <Route path="redirects" element={<Redirects />} />
              <Route path="languages" element={<Languages />} />
              <Route path="publishing" element={<Publishing />} />
              <Route path="*" element={<Navigate to={`${baseUrl}/pages`} replace />} />
            </Routes>
          </ScreenErrorBoundary>
        </div>
      </div>
    </ContentContext>
  )
}
