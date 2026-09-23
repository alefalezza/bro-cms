import { useMemo } from 'react'
import { Route, Routes } from 'react-router-dom'
import './App.css'
import { LoginForm } from './components/LoginForm'
import { RepositoryBrowser } from './components/RepositoryBrowser'
import { useGitHubAuth } from './hooks/useGitHubAuth'
import { createCmsClient } from './worker/cmsClient'

function SiteIndex() {
  return <main className="app-main"><h2>Index</h2></main>
}

function SiteSetup() {
  return <main className="app-main"><h2>Setup</h2></main>
}

function App() {
  const { token, user, login, logout, isLoading } = useGitHubAuth()
  const api = useMemo(createCmsClient, [])

  const handleLogout = async () => {
    try {
      await api.clear()
    } catch (error) {
      console.error('Worker cleanup failed:', error)
    } finally {
      logout()
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>BRO - Github cms</h1>
        {user && (
          <div className="user-info">
            <img src={user.avatar_url} alt={user.login} className="avatar" />
            <span>{user.login}</span>
            <button onClick={handleLogout} className="btn-secondary">Logout</button>
          </div>
        )}
      </header>

      {!token ? <main className="app-main"><LoginForm onLogin={login} isLoading={isLoading} /></main> : (
        <Routes>
          <Route path="/sites/:owner/:repository" element={<SiteIndex />} />
          <Route path="/setup/:owner/:repository" element={<SiteSetup />} />
          <Route path="*" element={<main className="app-main"><RepositoryBrowser api={api} token={token} /></main>} />
        </Routes>
      )}
    </div>
  )
}

export default App
