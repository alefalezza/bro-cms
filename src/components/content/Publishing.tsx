import { useEffect, useState } from 'react'
import { Check, CloudDownload, CloudUpload, RefreshCw, RotateCcw, Server, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AdapterUpdate } from '../../content/adapterVersions'
import type { ContentChange, Deployment } from '../../content/contentView'
import { ErrorMessage } from '../ErrorMessage'
import { LoaderMark } from '../Loader'
import { menusPath, redirectsPath, useContent } from './contentContext'
import { changeKindText, countText, languageLabel } from './contentText'
import { TranslationConflicts } from './TranslationConflicts'
import { DestinationSettings } from './DestinationSettings'

const pollInterval = 5000
/** GitHub can take some seconds to create the run of a new commit. */
const runCreationTime = 60_000

export function Publishing() {
  const { view, run, isLocked: isBusy, unsaved, baseUrl } = useContent()
  const [error, setError] = useState<unknown>(null)
  /** A new number rereads the deployment. */
  const [refreshes, setRefreshes] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isEditingDestination, setIsEditingDestination] = useState(false)
  const hasConflicts = view.changes.some(({ conflict }) => conflict)
  const hasProblems = view.changes.some(({ problems }) => problems > 0) || view.menuProblems > 0 || view.redirectProblems > 0
  const hasLanguageProblems = view.languages === 'invalid' || view.translationConflicts.length > 0
  const areListsUnsaved = unsaved[menusPath] !== undefined || unsaved[redirectsPath] !== undefined
  const isAdapterCustom = view.adapterUpdates.some(({ isCustom }) => isCustom)
  const hasUnsaved = Object.keys(unsaved).length > 0

  const perform = async (action: Parameters<typeof run>[0]) => {
    setError(null)
    try {
      await run(action)
      return true
    } catch (cause) {
      setError(cause)
      return false
    }
  }

  const publish = async () => {
    if (isAdapterCustom && !window.confirm(replaceQuestion(view.adapterUpdates))) return
    if (await perform({ type: 'publish', replaceAdapter: isAdapterCustom })) return
    // Show what changed on GitHub, while keeping the reason of the failure visible.
    await run({ type: 'open' }).catch(() => undefined)
  }

  const refresh = async () => {
    setIsRefreshing(true)
    if (await perform({ type: 'open' })) setRefreshes((count) => count + 1)
    setIsRefreshing(false)
  }

  return (
    <section>
      <div className="page-heading">
        <h3>Pubblicazione</h3>
        <button type="button" className="btn-secondary" disabled={isBusy} onClick={refresh}>
          {isRefreshing ? <LoaderMark /> : <RefreshCw />}{isRefreshing ? 'Aggiornamento...' : 'Aggiorna da GitHub'}
        </button>
      </div>
      {error !== null && <ErrorMessage error={error} />}

      {view.changes.length === 0
        ? <p>Non ci sono modifiche da pubblicare.</p>
        : (
          <>
            <ul className="site-list" aria-label="Modifiche da pubblicare">
              {view.changes.map((change) => (
                <ChangeRow
                  key={change.path} change={change} isBusy={isBusy} baseUrl={baseUrl}
                  // Discarding a Page can also change other files: retrying an earlier save of theirs would undo that.
                  canDiscard={change.subject !== 'page' || Object.keys(unsaved).every((path) => path === change.path)}
                  onKeep={() => perform({ type: 'keep-mine', path: change.path })}
                  onDiscard={() => perform({ type: 'discard', path: change.path })}
                />
              ))}
            </ul>
            {hasConflicts && <p className="notice">Alcuni contenuti sono cambiati anche su GitHub: scegli quale versione tenere.</p>}
            {hasProblems && <p className="notice">Completa i contenuti con problemi prima di pubblicare.</p>}
            {view.languages === 'invalid' && <p className="notice">Le impostazioni delle lingue nel sito non sono valide: <Link to={`${baseUrl}/languages`}>correggile</Link> prima di pubblicare.</p>}
            {areListsUnsaved && <p className="notice">Le modifiche ai menu o ai redirect non sono ancora salvate in questo browser: salvale prima di pubblicare o di scartare una pagina.</p>}
            {view.menuProblems > 0 && <p className="notice">Alcune voci non hanno una destinazione valida: <Link to={`${baseUrl}/menus`}>correggi i menu</Link>.</p>}
            {view.redirectProblems > 0 && <p className="notice">Alcuni redirect non possono funzionare: <Link to={`${baseUrl}/redirects`}>correggi i redirect</Link>.</p>}
            {view.addedSupportFiles.length > 0 && (
              <p className="notice">
                Per far funzionare i redirect, Bro aggiungerà al sito {countText(view.addedSupportFiles.length, 'file', 'file')} senza modificare quelli esistenti:
                {' '}{view.addedSupportFiles.join(', ')}.
              </p>
            )}
            {view.adapterUpdates.length > 0 && (
              <p className="notice">
                {view.languages && view.languages !== 'invalid' ? 'Per mostrare le lingue' : 'Per pubblicare le sottopagine'}, Bro aggiornerà nel sito i propri file: {view.adapterUpdates.map(({ path }) => path).join(', ')}.
                {isAdapterCustom && ' Un tecnico li ha modificati: prima di sostituirli ti verrà chiesta conferma.'}
              </p>
            )}
            <button type="button" className="btn-primary" disabled={isBusy || hasConflicts || hasProblems || hasLanguageProblems || hasUnsaved} onClick={publish}>
              {isBusy ? <LoaderMark /> : <CloudUpload />}{isBusy ? 'Attendi...' : `Pubblica ${countText(view.changes.length, 'modifica', 'modifiche')}`}
            </button>
          </>
        )}

      {view.translationConflicts.length > 0 && (
        <TranslationConflicts conflicts={view.translationConflicts} onUnlink={(slug) => perform({ type: 'unlink-translation', slug })}>
          Alcune pagine sono traduzioni della stessa pagina nella stessa lingua. Scollega quelle di troppo prima di pubblicare.
        </TranslationConflicts>
      )}
      <DeploymentStatus key={refreshes} onCheckDestination={() => setIsEditingDestination(true)} />
      <DestinationSettings isEditing={isEditingDestination} onEdit={setIsEditingDestination} />
    </section>
  )
}

function replaceQuestion(updates: AdapterUpdate[]): string {
  const files = updates.filter(({ isCustom }) => isCustom).map(({ path }) => path).join(', ')
  return `Un tecnico ha modificato questi file di Bro nel sito: ${files}. Per pubblicare vanno sostituiti e le sue modifiche resteranno solo nella cronologia di GitHub. Sostituirli e pubblicare?`
}

interface ChangeRowProps {
  change: ContentChange
  isBusy: boolean
  canDiscard: boolean
  baseUrl: string
  onKeep(): void
  onDiscard(): void
}

function ChangeRow({ change, isBusy, canDiscard, baseUrl, onKeep, onDiscard }: ChangeRowProps) {
  const editorUrl = change.kind === 'deleted' || change.subject === 'image' ? null
    : change.subject === 'menus' ? `${baseUrl}/menus`
    : change.subject === 'redirects' ? `${baseUrl}/redirects` : `${baseUrl}/pages/${change.path.slice('bro/pages/'.length, -'.json'.length)}`
  const discard = () => {
    const others = change.discardedWith.map((name) => `“${name}”`).join(', ')
    const warning = others && ` Verranno scartate anche le modifiche a ${others}, che ora usa l’indirizzo a cui questa pagina ritorna.`
    const restored = change.replacedPage ? ` Tornerà anche la pagina “${change.replacedPage}”.` : ''
    const unlinked = change.unlinkedPages.map((name) => `“${name}”`).join(', ')
    const links = unlinked && ` Non saranno più collegate come traduzioni: ${unlinked}.`
    if (window.confirm(`Scartare la modifica a “${change.name}” e tornare alla versione di GitHub?${warning}${restored}${links}`)) onDiscard()
  }
  return (
    <li className="site-item">
      <span className="site-name">
        <strong>{editorUrl ? <Link to={editorUrl}>{change.name}</Link> : change.name}</strong>
        <span className="secondary">{changeKindText[change.kind]}{change.replacedPage && `. Sostituisce la pagina “${change.replacedPage}”`}</span>
      </span>
      <span className="badges">
        {change.language && <span className="badge">{languageLabel(change.language)}</span>}
        {change.problems > 0 && <span className="badge badge-problem">{countText(change.problems, 'problema', 'problemi')}</span>}
        {change.conflict && <span className="badge badge-problem">Cambiato su GitHub</span>}
        {change.conflict && <button type="button" className="btn-secondary" disabled={isBusy} onClick={onKeep}><Check />Tieni la mia versione</button>}
        {change.subject === 'image' ? <span className="secondary">Usata nelle modifiche</span> : (
          <button
            type="button" className="btn-secondary" disabled={isBusy || !canDiscard} onClick={discard}
            aria-label={change.conflict ? `Usa la versione di GitHub: ${change.name}` : `Scarta: ${change.name}`}
          >{change.conflict ? <CloudDownload /> : <Undo2 />}{change.conflict ? 'Usa la versione di GitHub' : 'Scarta'}</button>
        )}
      </span>
    </li>
  )
}

/** Follows the workflow of the current commit until it ends. */
function DeploymentStatus({ onCheckDestination }: { onCheckDestination(): void }) {
  const { api, owner, name, publishedAt } = useContent()
  const [deployment, setDeployment] = useState<Deployment | null>(null)
  const [error, setError] = useState<unknown>(null)
  /** A new object starts reading again. */
  const [request, setRequest] = useState({ delay: 0 })
  const [isRestarting, setIsRestarting] = useState(false)

  useEffect(() => {
    let current = true
    let timer = 0
    const read = async () => {
      try {
        const next = await api.readDeployment(owner, name)
        if (!current) return
        const isRunExpected = next.state === 'none' && publishedAt !== null && Date.now() - publishedAt < runCreationTime
        const state = isRunExpected ? 'waiting' : next.state
        setDeployment({ ...next, state })
        setError(null)
        // Wait for each answer before asking again, however slow GitHub is.
        if (state === 'waiting' || state === 'running') timer = window.setTimeout(read, pollInterval)
      } catch (cause) {
        if (current) setError(cause)
      }
    }
    timer = window.setTimeout(read, request.delay)
    return () => { current = false; clearTimeout(timer) }
  }, [api, owner, name, publishedAt, request])

  const restart = async (runId: number) => {
    setError(null)
    setIsRestarting(true)
    try {
      await api.restartDeployment(owner, name, runId)
      setDeployment((previous) => previous && { ...previous, state: 'waiting' })
      setRequest({ delay: pollInterval })
    } catch (cause) {
      setError(cause)
    } finally {
      setIsRestarting(false)
    }
  }

  const repositoryUrl = `https://github.com/${owner}/${name}`
  // An error stops the reading until the User retries.
  const isFollowed = error === null && (deployment?.state === 'waiting' || deployment?.state === 'running')
  return (
    <section className="card deployment">
      <h4>Stato del sito</h4>
      {error !== null && <ErrorMessage error={error} onRetry={() => { setError(null); setRequest({ delay: 0 }) }} />}
      <div role="status">
        {!deployment && error === null && <p><LoaderMark />Lettura dello stato...</p>}
        {deployment && <p>{isFollowed && <LoaderMark />}{deploymentText[deployment.state]}</p>}
        {deployment?.state === 'failed' && (deployment.destination === 'ftp'
          ? <p>Il sito online può essere aggiornato solo in parte. Controlla server, cartella e credenziali: il motivo è nei dettagli su GitHub.</p>
          : <p>Il sito online non è cambiato.</p>)}
      </div>
      {deployment && (
        <div className="actions">
          {deployment.siteUrl && deployment.state === 'succeeded'
            && <a href={deployment.siteUrl} target="_blank" rel="noreferrer">Apri il sito</a>}
          {deployment.runUrl && <a href={deployment.runUrl} target="_blank" rel="noreferrer">Dettagli su GitHub</a>}
          {deployment.state === 'failed' && deployment.destination === 'ftp'
            && <button type="button" className="btn-secondary" onClick={onCheckDestination}><Server />Controlla la destinazione</button>}
          {deployment.state === 'failed' && deployment.runId !== null && (
            <button type="button" className="btn-secondary" disabled={isRestarting} onClick={() => restart(deployment.runId!)}>
              {isRestarting ? <LoaderMark /> : <RotateCcw />}{isRestarting ? 'Attendi...' : 'Riprova la pubblicazione'}
            </button>
          )}
        </div>
      )}
      {deployment?.destination === 'pages' && deployment.state !== 'succeeded' && (
        <p className="secondary">
          Prima pubblicazione? Nelle <a href={`${repositoryUrl}/settings/pages`} target="_blank" rel="noreferrer">impostazioni di Pages</a>
          {' '}scegli <strong>GitHub Actions</strong> come <strong>Source</strong>. Per i repository privati può servire un piano a pagamento.
        </p>
      )}
    </section>
  )
}

const deploymentText: Record<Deployment['state'], string> = {
  waiting: 'Modifiche inviate. In attesa che GitHub avvii la pubblicazione...',
  running: 'Pubblicazione in corso...',
  succeeded: 'Il sito è aggiornato.',
  failed: 'La pubblicazione non è riuscita.',
  none: 'I contenuti pubblicati sono su GitHub, ma non risulta alcuna pubblicazione automatica del sito per questa versione.',
}
