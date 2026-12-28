import { useCallback, useEffect, useRef, useState } from 'react'
import { Power } from 'lucide-react'
import type { ActivationOptions, ActivationProblem } from '../activation/activationPlan'
import type { ActivationPreview } from '../activation/siteActivation'
import type { Site } from '../repositories/repositorySelection'
import type { CmsClient } from '../worker/cmsClient'
import { ErrorMessage } from './ErrorMessage'
import { Loader, LoaderMark } from './Loader'

const problemText: Record<Exclude<ActivationProblem['kind'], 'conflict'>, string> = {
  'not-astro': 'Il repository contiene file, ma non un progetto Astro nella cartella principale.',
  'no-source-directory': 'Il progetto non ha la cartella src/, necessaria per aggiungere le pagine di Bro.',
  'unsupported-astro': 'Bro richiede Astro 5 o una versione successiva. Aggiorna Astro e riprova.',
  'name-required': 'Indica il nome del sito.',
  'prefix-required': 'Indica l’indirizzo sotto cui pubblicare le pagine di Bro.',
  'prefix-invalid': 'L’indirizzo può contenere solo lettere minuscole, numeri e trattini.',
  'prefix-missing-in-config': 'Il sito gestisce già tutti gli indirizzi principali. Aggiungi “pagesPrefix” a bro/config.json e ricarica.',
  'prefix-taken': 'Il sito usa già questo indirizzo per altre pagine dinamiche. Scegline un altro.',
}

interface SiteActivationProps {
  api: CmsClient
  site: Site
  onActivated(site: Site): void
}

export function SiteActivation({ api, site: { owner, name }, onActivated }: SiteActivationProps) {
  const [preview, setPreview] = useState<ActivationPreview | null>(null)
  const [options, setOptions] = useState<ActivationOptions | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [isActivating, setIsActivating] = useState(false)
  const [isUpdating, setIsUpdating] = useState(true)
  const latestRequest = useRef(0)

  const refresh = useCallback(async (chosen?: ActivationOptions) => {
    const request = ++latestRequest.current
    setIsUpdating(true)
    setError(null)
    try {
      const next = await api.previewActivation(owner, name, chosen)
      // While the user types, only the answer to the latest choice matters.
      if (request !== latestRequest.current) return
      setPreview(next)
      setOptions(next.options)
    } catch (cause) {
      if (request === latestRequest.current) setError(cause)
    } finally {
      if (request === latestRequest.current) setIsUpdating(false)
    }
  }, [api, owner, name])

  useEffect(() => { void refresh() }, [refresh])

  const change = (changes: Partial<ActivationOptions>) => {
    if (!options) return
    const chosen = { ...options, ...changes }
    setOptions(chosen)
    void refresh(chosen)
  }

  const activate = async () => {
    if (!preview || !options) return
    setIsActivating(true)
    setError(null)
    try {
      onActivated(await api.activateSite(owner, name, options, preview.head))
    } catch (cause) {
      setError(cause)
      setIsActivating(false)
    }
  }

  if (!preview || !options) {
    return error === null
      ? <Loader>Analisi del repository...</Loader>
      : <ErrorMessage error={error} onRetry={() => refresh()} />
  }

  const isNew = preview.kind === 'new-site'
  const keepsConfig = preview.kept.includes('bro/config.json')
  return (
    <section className="card activation">
      <h3>{isNew ? 'Crea il sito' : 'Attiva Bro su questo sito'}</h3>
      <p>
        {isNew
          ? 'Bro creerà un sito Astro completo, con una pagina iniziale, un menu e la pubblicazione su GitHub Pages.'
          : 'Bro aggiungerà solo file nuovi. Pagine, codice e dipendenze attuali non cambieranno.'}
      </p>

      <fieldset disabled={isActivating}>
        {!keepsConfig && (
          <label>
            Nome del sito
            <input className="input" value={options.websiteName} onChange={(event) => change({ websiteName: event.target.value })} />
          </label>
        )}
        {!isNew && preview.layouts.length > 0 && (
          <label>
            Aspetto delle pagine di Bro
            <select className="input" value={options.layout ?? ''} onChange={(event) => change({ layout: event.target.value || null })}>
              {preview.layouts.map((layout) => <option key={layout} value={layout}>{layout.slice('src/layouts/'.length)}</option>)}
              <option value="">Pagina semplice, senza il layout del sito</option>
            </select>
            {options.layout && (
              <span className="secondary">Bro passa a questo layout solo il titolo. Se richiede altri dati, un tecnico dovrà adattare src/layouts/BroPage.astro.</span>
            )}
          </label>
        )}
        {preview.needsPrefix && !keepsConfig && (
          <label>
            Indirizzo delle pagine di Bro
            <input
              className="input" placeholder="pagine" value={options.pagesPrefix}
              onChange={(event) => change({ pagesPrefix: event.target.value.trim() })}
            />
            <span className="secondary">Il sito gestisce già tutti gli indirizzi principali. Con “pagine”, una pagina di Bro sarà /pagine/chi-siamo/.</span>
          </label>
        )}
        {!isNew && (
          <label className="checkbox">
            <input
              type="checkbox" checked={options.addPagesWorkflow}
              onChange={(event) => change({ addPagesWorkflow: event.target.checked })}
            />
            Pubblica il sito con GitHub Pages
          </label>
        )}
      </fieldset>
      {!isNew && preview.hasWorkflow && (
        <p className="secondary">Il repository ha già dei workflow. Attiva questa opzione solo se nessuno di essi pubblica il sito.</p>
      )}
      {preview.customBuild && options.addPagesWorkflow && (
        <p className="secondary">Lo script di build è personalizzato: un tecnico deve verificare che usi l’indirizzo di GitHub Pages (variabili SITE_ORIGIN e SITE_BASE).</p>
      )}

      {preview.problems.length > 0 && (
        <ul className="problems" aria-label="Da risolvere">
          {preview.problems.map((problem) => (
            <li key={problem.kind}>
              {problem.kind === 'conflict'
                ? <>Questi file esistono già e non verranno sovrascritti. Spostali o rinominali: {problem.paths.join(', ')}</>
                : problemText[problem.kind]}
            </li>
          ))}
        </ul>
      )}

      <details>
        <summary>File da aggiungere al branch {preview.branch} ({preview.files.length})</summary>
        <ul className="file-list">{preview.files.map((path) => <li key={path}><code>{path}</code></li>)}</ul>
        {preview.kept.length > 0 && <p className="secondary">Mantenuti senza modifiche: {preview.kept.join(', ')}</p>}
      </details>

      {error !== null && <ErrorMessage error={error} onRetry={() => refresh(options)} />}
      <button
        type="button" className="btn-primary" onClick={activate}
        disabled={isActivating || isUpdating || preview.problems.length > 0}
      >
        {isActivating ? <LoaderMark /> : <Power />}{isActivating ? 'Attivazione...' : isNew ? 'Crea il sito' : 'Attiva Bro'}
      </button>
    </section>
  )
}
