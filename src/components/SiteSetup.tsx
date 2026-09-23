import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { EligibleRepository } from '../repositories/repositorySelection'
import type { CmsClient } from '../worker/cmsClient'

interface SiteSetupProps {
  api: CmsClient
  repository: EligibleRepository
}

export function SiteSetup({ api, repository }: SiteSetupProps) {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const initialize = async () => {
    setIsLoading(true)
    setError(null)
    try {
      await api.initialize(repository)
      navigate(`/sites/${repository.owner}/${repository.name}`)
    } catch (cause) {
      console.error(cause)
      setError('Unable to initialize Bro CMS in this repository.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="app-main">
      <h2>Setup</h2>
      <p>Il repository è vuoto, se vuoi possiamo inizializzare Bro CMS qui</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={initialize} disabled={isLoading}>
        {isLoading ? 'Inizializzazione...' : 'Inizializza Bro in questo repository'}
      </button>
    </main>
  )
}
