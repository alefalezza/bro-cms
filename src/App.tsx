import { useCallback, useEffect, useMemo, useState } from 'react'
import { HashRouter, Link, Route, Routes, useMatch } from 'react-router-dom'
import './App.css'
import { endAssistantSession } from './assistant/sessionEnd'
import { clearTabData, githubTokenStorageKey } from './auth/githubAuth'
import logo from './assets/logo-h.svg?raw'
import { ErrorMessage } from './components/ErrorMessage'
import { Footer } from './components/Footer'
import { HomePage } from './components/HomePage'
import { Loader } from './components/Loader'
import { SiteList } from './components/SiteList'
import { SitePage } from './components/SitePage'
import { UpdateNotice, type WatchVersion } from './components/UpdateNotice'
import { useGitHubAuth } from './hooks/useGitHubAuth'
import { guideUrl } from './links'
import { createCmsClient, type CmsClient } from './worker/cmsClient'

/** Gives the Worker its session before any route can use it, whichever URL was opened. */
function Session({ api, token, headerSlot }: { api: CmsClient; token: string; headerSlot: HTMLElement | null }) {
  const [readyToken, setReadyToken] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)

  const connect = useCallback(() => {
    setError(null)
    api.setToken(token).then(() => setReadyToken(token), setError)
  }, [api, token])

  useEffect(connect, [connect])

  if (error !== null) return <main className="app-main"><ErrorMessage error={error} onRetry={connect} /></main>
  if (readyToken !== token) return <main className="app-main"><Loader>Avvio di Bro...</Loader></main>
  return (
    <Routes>
      <Route path="/sites/:owner/:repository/*" element={<SitePage api={api} headerSlot={headerSlot} />} />
      <Route path="*" element={<SiteList api={api} />} />
    </Routes>
  )
}

function Shell({ watchVersion }: AppProps) {
  const { token, user, login, logout, expireSession, sessionExpired } = useGitHubAuth()
  /** Where the site page shows which Site is open. */
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const isAbout = useMatch('/about') !== null
  const isSiteOpen = useMatch('/sites/:owner/:repository/*') !== null
  const api = useMemo(() => createCmsClient({ onUnauthorized: expireSession }), [expireSession])

  // Runs after the session has ended for any reason, so a failed Worker cannot keep the user signed in.
  useEffect(() => {
    if (token) return
    api.clear().catch((error) => console.error('Worker cleanup failed:', error))
    endAssistantSession()
    // Also at the start, for a tab that was closed or suspended during the logout.
    clearTabData()
  }, [api, token])

  // A logout in another tab cannot reach what this one holds.
  useEffect(() => {
    const endWithOtherTab = ({ key, newValue, storageArea }: StorageEvent) => {
      if (storageArea !== localStorage || newValue !== null || (key !== null && key !== githubTokenStorageKey)) return
      endAssistantSession()
      clearTabData()
    }
    window.addEventListener('storage', endWithOtherTab)
    return () => window.removeEventListener('storage', endWithOtherTab)
  }, [])

  const handleLogout = async () => {
    // A Worker that does not answer must not prevent logout, but the User must know what is at risk.
    const timeout = new Promise<null>((resolve) => setTimeout(resolve, 1000, null))
    // At `/about` no Session has given the token to the Worker.
    const ready = isAbout ? api.setToken(token!) : Promise.resolve()
    const drafts = await Promise.race([ready.then(() => api.countDrafts()).catch(() => null), timeout])
    const warning = drafts === null ? 'Potresti avere modifiche non pubblicate.' : 'Hai modifiche non pubblicate.'
    if (drafts !== 0 && !window.confirm(`${warning} Se esci verranno eliminate da questo browser. Vuoi uscire?`)) return
    logout()
  }

  return (
    <div className="app">
      <header className="app-header">
        {token && isSiteOpen && (
          <Link to="/" className="btn-icon header-icon" aria-label="Dashboard" title="Dashboard">
            {/* Nine tiles, three by three. */}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z" /></svg>
          </Link>
        )}
        <h1>
          {/* Inline, because an SVG shown as an image cannot use the Outfit typeface of the page. */}
          <Link to="/" className="logo" aria-label="Bro CMS" dangerouslySetInnerHTML={{ __html: logo }} />
        </h1>
        <div className="site-identity" ref={setHeaderSlot} />
        {/* A new tab keeps the current screen. */}
        <a href={guideUrl} target="_blank" rel="noreferrer" className="btn-icon header-icon" aria-label="Guida" title="Guida">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8v.1" /></svg>
        </a>
        {token && (
          <div className="user-info">
            {user && <><img src={user.avatar_url} alt="" className="avatar" /><span className="user-login" title={user.login}>{user.login}</span></>}
            <button type="button" onClick={handleLogout} className="btn-icon header-icon" aria-label="Esci" title="Esci">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            </button>
          </div>
        )}
      </header>
      {watchVersion && <UpdateNotice watchVersion={watchVersion} />}
      {/* The key starts the page again when a session begins or ends, but not when a late answer reports an expired one. */}
      {token && !isAbout
        ? <Session api={api} token={token} headerSlot={headerSlot} />
        : <HomePage key={String(token !== null)} isConnected={token !== null} onLogin={login} sessionExpired={sessionExpired} />}
      <Footer />
    </div>
  )
}

interface AppProps {
  /** Absent where Bro has no offline copy: during development and in browsers without support. */
  watchVersion?: WatchVersion
}

/** Screens are addressed after `#`, because GitHub Pages cannot serve the application at other paths. */
export default function App({ watchVersion }: AppProps) {
  return <HashRouter><Shell watchVersion={watchVersion} /></HashRouter>
}
