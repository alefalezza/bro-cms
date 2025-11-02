import { useState, FormEvent } from 'react'

interface LoginFormProps {
  onLogin: (token: string) => Promise<void>
  isLoading: boolean
}

export function LoginForm({ onLogin, isLoading }: LoginFormProps) {
  const [token, setToken] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    
    if (!token.trim()) {
      setError('Please enter a GitHub token')
      return
    }

    try {
      await onLogin(token)
    } catch (err) {
      setError('Invalid token. Please check your Personal Access Token.')
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Login to GitHub</h2>
        <p className="login-instructions">
          Enter your GitHub Personal Access Token to access repositories.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="token">Personal Access Token</label>
            <input
              type="password"
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              disabled={isLoading}
              className="input"
            />
            <small className="help-text">
              Create a token at{' '}
              <a
                href="https://github.com/settings/tokens/new?scopes=repo"
                target="_blank"
                rel="noopener noreferrer"
              >
                github.com/settings/tokens
              </a>
              {' '}with 'repo' scope.
            </small>
          </div>
          {error && <div className="error-message">{error}</div>}
          <button type="submit" disabled={isLoading} className="btn-primary">
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  )
}
