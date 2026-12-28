import { useState, type FormEvent } from 'react'
import { LogIn } from 'lucide-react'
import { githubTokenCreationUrl } from '../auth/githubAuth'
import { CmsError } from '../cmsError'
import { ErrorMessage } from './ErrorMessage'
import { LoaderMark } from './Loader'

interface LoginFormProps {
  onLogin: (token: string) => Promise<void>
  isLoading: boolean
  sessionExpired?: boolean
}

export function LoginForm({ onLogin, isLoading, sessionExpired = false }: LoginFormProps) {
  const [token, setToken] = useState('')
  const [error, setError] = useState<unknown>(sessionExpired ? new CmsError('unauthorized') : null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await onLogin(token.trim())
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <main className="app-main login">
      <section className="card">
        <h2>Connetti GitHub</h2>
        <p>Bro lavora direttamente sui tuoi repository. Serve un token personale, da creare una sola volta.</p>
        <ol className="login-steps">
          <li>
            <a href={githubTokenCreationUrl} target="_blank" rel="noopener noreferrer">Crea il token su GitHub</a>:
            {' '}nome e permessi sono già compilati.
          </li>
          <li>In <strong>Repository access</strong> scegli <strong>Only select repositories</strong> e seleziona i siti da gestire.</li>
          <li>Premi <strong>Generate token</strong>, copialo e incollalo qui.</li>
        </ol>
        <form onSubmit={handleSubmit}>
          <label htmlFor="token">Token GitHub</label>
          <input
            type="password" id="token" className="input" autoComplete="off" placeholder="github_pat_..."
            value={token} onChange={(event) => setToken(event.target.value)} disabled={isLoading}
          />
          {error !== null && <ErrorMessage error={error} />}
          <button type="submit" disabled={isLoading || !token.trim()} className="btn-primary">
            {isLoading ? <LoaderMark /> : <LogIn />}{isLoading ? 'Connessione...' : 'Connetti'}
          </button>
        </form>
        <p className="secondary">Il token resta in questo browser finché non esci.</p>
      </section>
    </main>
  )
}
