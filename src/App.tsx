import { Octokit } from '@octokit/rest'
import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import './App.css'
import { LoginForm } from './components/LoginForm'
import { RepositoryBrowser } from './components/RepositoryBrowser'
import { useGitHubAuth } from './hooks/useGitHubAuth'
import { HtmlEditor } from './pages/HtmlEditor'
import { RepositoryContents } from './pages/RepositoryContents'

function App() {
  const { token, user, login, logout, isLoading } = useGitHubAuth()
  const [octokit, setOctokit] = useState<Octokit | null>(null)

  useEffect(() => {
    if (token) {
      setOctokit(new Octokit({ auth: token }))
    } else {
      setOctokit(null)
    }
  }, [token])

  return (
    <div className="app">
      <header className="app-header">
        <h1>BRO - Github cms</h1>
        {user && (
          <div className="user-info">
            <img src={user.avatar_url} alt={user.login} className="avatar" />
            <span>{user.login}</span>
            <button onClick={logout} className="btn-secondary">
              Logout
            </button>
          </div>
        )}
      </header>

      <main className="app-main">
        {!token ? (
          <LoginForm onLogin={login} isLoading={isLoading} />
        ) : octokit ? (
          <Routes>
            <Route path="/" element={<RepositoryBrowser octokit={octokit} />} />
            <Route path="/repo/:owner/:repo" element={<RepositoryContents octokit={octokit} />} />
            <Route path="/edit/:owner/:repo/:path" element={<HtmlEditor octokit={octokit} />} />
          </Routes>
        ) : null}
      </main>
    </div>
  )
}

export default App
