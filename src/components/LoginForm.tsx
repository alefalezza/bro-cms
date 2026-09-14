import { useState, type FormEvent } from 'react'
import { githubTokenCreationUrl } from '../auth/githubAuth'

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
    } catch {
      setError('Invalid token. Please check your Personal Access Token.')
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Login to GitHub</h2>
        <p className="login-instructions">
           Create a fine-grained GitHub Personal Access Token for Bro-managed repositories, then paste it below.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
             <label htmlFor="token">Fine-grained Personal Access Token</label>
            <input
              type="password"
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
               placeholder="github_pat_xxxxxxxxxxxxxxxxxxxx"
              disabled={isLoading}
              className="input"
            />
            <small className="help-text">
              Create a token at{' '}
              <a
                 href={githubTokenCreationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                 prefilled GitHub token form
              </a>
               {' '}Choose resource owner and only repositories Bro manages before generating it. Keep write access for Contents.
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
