import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { createAssistantSite, type LatestContent } from '../../assistant/assistantSite'
import type { ContentView } from '../../content/contentView'
import type { CmsClient } from '../../worker/cmsClient'
import { ErrorMessage } from '../ErrorMessage'
import { Loader } from '../Loader'
import { AssistantArea } from './AssistantArea'
import { ContentContext, menusPath, pagePath, redirectsPath, type ContentSession, type SaveAction, type UnsavedEdit } from './contentContext'
import { Languages } from './Languages'
import { MenuEditor } from './MenuEditor'
import { NewPage } from './NewPage'
import { newPageRoute } from './newPagePath'
import { PageEditor } from './PageEditor'
import { PageList } from './PageList'
import { Publishing } from './Publishing'
import { Redirects } from './Redirects'
import { ScreenErrorBoundary } from './ScreenErrorBoundary'
import { SiteNav } from './SiteNav'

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
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const { pathname } = useLocation()
  const baseUrl = `/sites/${owner}/${name}`

  /** The same as the state, but updated at once: the assistant can act before the next render. */
  const latest = useRef<LatestContent>({ view: null, unsaved: {}, locks: 0, screen: '' })
  const showView = useCallback((next: ContentView) => { setView(latest.current.view = next) }, [])
  const changeUnsaved = useCallback((change: (edits: Record<string, UnsavedEdit>) => Record<string, UnsavedEdit>) => {
    setUnsaved(latest.current.unsaved = change(latest.current.unsaved))
  }, [])
  const changeLocks = useCallback((difference: number) => { setLocks(latest.current.locks += difference) }, [])
  const openScreen = pathname.slice(baseUrl.length + 1)
  useLayoutEffect(() => { latest.current.screen = openScreen }, [openScreen])

  const run = useCallback<ContentSession['run']>(async (action) => {
    changeLocks(1)
    try {
      const next = await api.content(owner, name, action)
      showView(next)
      if (action.type === 'publish' || action.type === 'change-destination' || action.type === 'change-languages') setPublishedAt(Date.now())
      // These actions replace the file, so an edit that could not be saved no longer applies.
      const replaced = action.type === 'discard' ? action.path
        : action.type === 'delete-page' || action.type === 'move-page' ? pagePath(action.slug) : null
      if (replaced) changeUnsaved(({ [replaced]: _replaced, ...others }) => others)
      return next
    } finally {
      changeLocks(-1)
    }
  }, [api, owner, name, showView, changeUnsaved, changeLocks])

  const save = useCallback((action: SaveAction) => {
    const path = savedPath(action)
    changeUnsaved((edits) => ({ ...edits, [path]: { action, pending: (edits[path]?.pending ?? 0) + 1, error: null } }))
    const settle = (failure: unknown) => changeUnsaved((edits) => {
      const { [path]: edit, ...others } = edits
      if (!edit) return edits
      const pending = edit.pending - 1
      // Every save contains the whole file, so only the last result matters.
      return pending === 0 && failure === null ? others : { ...others, [path]: { ...edit, pending, error: failure } }
    })
    return api.content(owner, name, action).then(
      (next) => { showView(next); settle(null); return true },
      (failure) => { settle(failure); return false },
    )
  }, [api, owner, name, showView, changeUnsaved])

  const assistantSite = useMemo(() => createAssistantSite({ latest: () => latest.current, save, run }), [save, run])
  const assistantButton = useRef<HTMLButtonElement>(null)
  const toggleAssistant = useCallback(() => setIsAssistantOpen((isOpen) => !isOpen), [])
  const closeAssistant = useCallback(() => setIsAssistantOpen(false), [])
  const closeAssistantPanel = useCallback(() => {
    // In a narrow window the button is hidden until the panel is closed.
    flushSync(() => setIsAssistantOpen(false))
    assistantButton.current?.focus()
  }, [])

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
    () => view && { api, owner, name, baseUrl, view, run, isLocked: locks > 0, save, unsaved, collapsedPages, togglePage, publishedAt, isAssistantOpen, closeAssistant },
    [api, owner, name, baseUrl, view, run, locks, save, unsaved, collapsedPages, togglePage, publishedAt, isAssistantOpen, closeAssistant],
  )

  if (!session) {
    return error === null ? <Loader>Caricamento dei contenuti...</Loader> : <ErrorMessage error={error} onRetry={open} />
  }

  const failed = Object.values(unsaved).filter((edit) => edit.pending === 0 && edit.error !== null)
  return (
    <ContentContext value={session}>
      <div className="site-layout">
        <SiteNav assistantButton={assistantButton} onAssistant={toggleAssistant} />
        <div className="site-content">
          {failed.length > 0 && <ErrorMessage error={failed[0].error} onRetry={() => failed.forEach(({ action }) => save(action))} />}
          <ScreenErrorBoundary address={pathname}>
            <Routes>
              <Route path="pages" element={<PageList />} />
              <Route path={newPageRoute} element={<NewPage />} />
              <Route path="pages/*" element={<PageEditor />} />
              <Route path="menus" element={<MenuEditor />} />
              <Route path="redirects" element={<Redirects />} />
              <Route path="languages" element={<Languages />} />
              <Route path="publishing" element={<Publishing />} />
              <Route path="*" element={<Navigate to={`${baseUrl}/pages`} replace />} />
            </Routes>
          </ScreenErrorBoundary>
        </div>
        <AssistantArea site={assistantSite} screen={openScreen} isOpen={isAssistantOpen} onClose={closeAssistantPanel} />
      </div>
    </ContentContext>
  )
}
