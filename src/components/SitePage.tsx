import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'react-router-dom'
import type { Site } from '../repositories/repositorySelection'
import type { CmsClient } from '../worker/cmsClient'
import { ContentArea } from './content/ContentArea'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'
import { SiteActivation } from './SiteActivation'
import { incompatibilityReasons } from './siteText'

interface SitePageProps {
  api: CmsClient
  /** Element of the application header that shows the identity of the open Site. */
  headerSlot: HTMLElement | null
}

/** Reads the repository named by the URL on every visit, so reloads and shared links work. */
export function SitePage({ api, headerSlot }: SitePageProps) {
  const { owner = '', repository = '' } = useParams()
  // Remounting per repository prevents a late response from showing under another URL.
  return <SiteWorkspace key={`${owner}/${repository}`} api={api} headerSlot={headerSlot} owner={owner} name={repository} />
}

function SiteWorkspace({ api, headerSlot, owner, name }: SitePageProps & { owner: string; name: string }) {
  const [site, setSite] = useState<Site | null>(null)
  const [error, setError] = useState<unknown>(null)

  const load = useCallback(async () => {
    setError(null)
    setSite(null)
    try {
      setSite(await api.openSite(owner, name))
    } catch (cause) {
      setError(cause)
    }
  }, [api, owner, name])

  useEffect(() => { void load() }, [load])

  const siteName = site && 'websiteName' in site ? site.websiteName : name
  const address = `${owner}/${name}`
  return (
    <main className="app-main">
      {headerSlot && createPortal(
        <>
          <h2 title={siteName}>{siteName}</h2>
          <a href={`https://github.com/${address}`} target="_blank" rel="noreferrer" title={address}>{address}<span aria-hidden="true"> ↗</span></a>
        </>,
        headerSlot,
      )}
      {error !== null && <ErrorMessage error={error} onRetry={load} />}
      {!site && error === null && <Loader>Apertura del sito...</Loader>}
      {site && <SiteContent api={api} site={site} onSiteChange={setSite} />}
    </main>
  )
}

interface SiteContentProps {
  api: CmsClient
  site: Site
  onSiteChange(site: Site): void
}

function SiteContent({ api, site, onSiteChange }: SiteContentProps) {
  switch (site.status) {
    case 'configured': return <ContentArea api={api} owner={site.owner} name={site.name} />
    case 'incompatible':
      return <section className="card"><h3>Repository non utilizzabile</h3><p>{incompatibilityReasons[site.reason]}</p></section>
    default: return <SiteActivation api={api} site={site} onActivated={onSiteChange} />
  }
}
