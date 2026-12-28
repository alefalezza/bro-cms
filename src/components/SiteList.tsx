import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ListedSite } from '../repositories/repositorySelection'
import type { CmsClient } from '../worker/cmsClient'
import { EmptyRepositoryState } from './EmptyRepositoryState'
import { ErrorMessage } from './ErrorMessage'
import { Loader, LoaderMark } from './Loader'
import { incompatibilityReasons } from './siteText'

const statusLabels: Record<Exclude<ListedSite['status'], 'incompatible'>, string> = {
  configured: 'Pronto',
  incomplete: 'Da completare',
  adoptable: 'Sito Astro da attivare',
  'ready-to-initialize': 'Vuoto, da inizializzare',
  unverified: 'Da verificare',
}

export function SiteList({ api }: { api: CmsClient }) {
  const [sites, setSites] = useState<ListedSite[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setSites(await api.listSites())
    } catch (cause) {
      setError(cause)
    } finally {
      setIsLoading(false)
    }
  }, [api])

  useEffect(() => { void load() }, [load])

  const matches = (sites ?? []).filter((site) =>
    `${site.owner}/${site.name} ${site.description ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  const usable = matches.filter((site) => site.status !== 'incompatible')
  const incompatible = matches.filter((site) => site.status === 'incompatible')

  return (
    <main className="app-main">
      <div className="page-heading">
        <h2>I tuoi siti</h2>
        <button type="button" className="btn-secondary" onClick={load} disabled={isLoading}>
          {isLoading ? <LoaderMark /> : <RefreshCw />}{isLoading ? 'Caricamento...' : 'Aggiorna'}
        </button>
      </div>
      {error !== null && <ErrorMessage error={error} onRetry={load} />}
      {!sites && isLoading && <Loader>Caricamento dei repository...</Loader>}
      {sites?.length === 0 && <EmptyRepositoryState />}
      {sites && sites.length > 0 && (
        <>
          <input
            type="search" className="input" aria-label="Cerca un sito" placeholder="Cerca un sito"
            value={query} onChange={(event) => setQuery(event.target.value)}
          />
          {usable.length === 0 && (
            <p>{query.trim() ? 'Nessun sito utilizzabile corrisponde alla ricerca.' : 'Nessun repository utilizzabile con Bro.'}</p>
          )}
          <ul className="site-list">
            {usable.map((site) => (
              <li key={site.id}>
                <Link className="site-item" to={`/sites/${site.owner}/${site.name}`}>
                  <SiteName site={site} />
                  <span className={`badge badge-${site.status}`}>{statusLabels[site.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
          {incompatible.length > 0 && (
            <details>
              <summary>Repository non utilizzabili ({incompatible.length})</summary>
              <ul className="site-list">
                {incompatible.map((site) => (
                  <li key={site.id} className="site-item">
                    <SiteName site={site} />
                    <span className="secondary">{incompatibilityReasons[site.reason]}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </main>
  )
}

function SiteName({ site }: { site: ListedSite }) {
  return (
    <span className="site-name">
      <strong>{'websiteName' in site ? site.websiteName : site.name}</strong>
      <span className="secondary">{site.owner}/{site.name}{site.private && ' · Privato'}</span>
      {site.description && <span className="secondary">{site.description}</span>}
    </span>
  )
}
