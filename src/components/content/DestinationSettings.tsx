import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Pencil, Save, X } from 'lucide-react'
import { CmsError } from '../../cmsError'
import type { DestinationChange } from '../../deployment/destination'
import { findFtpProblems, normalizeFtpSettings, type FtpDeployment, type FtpField } from '../../deployment/ftpSettings'
import { ftpSecrets, ftpServerSecret } from '../../deployment/ftpWorkflow'
import { ErrorMessage } from '../ErrorMessage'
import { LoaderMark } from '../Loader'
import { useContent } from './contentContext'

interface DestinationSettingsProps { isEditing: boolean; onEdit(isEditing: boolean): void }

/** Shows where the Site is published and lets the User change it. */
export function DestinationSettings({ isEditing, onEdit }: DestinationSettingsProps) {
  const { view: { destination: { settings, workflow, customBuild } }, isLocked } = useContent()
  const [result, setResult] = useState<ReactNode>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(isEditing)
  useEffect(() => {
    if (wasEditing.current && !isEditing) editButton.current?.focus()
    wasEditing.current = isEditing
  }, [isEditing])

  return (
    <section className="card" aria-label="Destinazione del sito">
      <h4>Destinazione</h4>
      {settings === 'invalid' ? <p className="notice">I dati del server FTP nel sito non sono validi: indicali di nuovo.</p>
        : settings ? <p className="address-preview">Server FTP <strong>{settings.server}</strong>, cartella <strong>{settings.directory}</strong>. Indirizzo del sito: {settings.siteUrl}</p>
        : workflow === 'missing' ? <p>La pubblicazione è gestita dai tecnici del sito. Se scegli una destinazione, Bro aggiungerà la propria.</p>
        : <p>GitHub Pages</p>}
      {settings && workflow === 'missing' && <p className="notice">Nel sito manca il file che lo pubblica: salva di nuovo la destinazione per aggiungerlo.</p>}
      {customBuild && (settings || workflow !== 'missing') && (
        <p className="notice">Il sito usa un comando di build personalizzato: un tecnico deve fargli leggere l’indirizzo dalle variabili SITE_ORIGIN e SITE_BASE.</p>
      )}
      <div role="status">{result}</div>
      {isEditing
        ? <DestinationForm onClose={(message) => { setResult(message); onEdit(false) }} />
        : <button ref={editButton} type="button" className="btn-secondary" disabled={isLocked} onClick={() => { setResult(null); onEdit(true) }}><Pencil />Cambia destinazione</button>}
    </section>
  )
}

const empty: FtpDeployment = { kind: 'ftp', protocol: 'ftps', server: '', port: 21, directory: '/', siteUrl: '' }
const problemText: Record<FtpField, string> = {
  server: 'Indica solo il nome del server, come ftp.esempio.it.',
  port: 'Indica un numero da 1 a 65535. Di solito è 21.',
  directory: 'Indica una cartella come /public_html/, senza “..”.',
  siteUrl: 'Indica l’indirizzo completo, come https://www.esempio.it/.',
}

function DestinationForm({ onClose }: { onClose(result: ReactNode): void }) {
  const { api, owner, name, view: { destination }, run, isLocked } = useContent()
  const current = destination.settings === 'invalid' ? null : destination.settings
  const [kind, setKind] = useState<'pages' | 'ftp'>(destination.settings ? 'ftp' : 'pages')
  const [settings, setSettings] = useState(current ?? empty)
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [areOnGitHub, setAreOnGitHub] = useState(false)
  /** Null while unknown, also because the token may not be able to tell. */
  const [areSaved, setAreSaved] = useState<boolean | null>(null)
  const [isChecked, setIsChecked] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isRefused, setIsRefused] = useState(false)
  /** Previous server, when its credentials may have been replaced by a change that failed later. */
  const [stoppedServer, setStoppedServer] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    let isCurrent = true
    api.hasCredentials(owner, name).then((saved) => { if (isCurrent) setAreSaved(saved) }, () => undefined)
    return () => { isCurrent = false }
  }, [api, owner, name])

  const normalized = normalizeFtpSettings(settings)
  const problems = isChecked ? findFtpProblems(normalized) : []
  // The saved credentials belong to one server.
  const canKeep = current?.server === normalized.server && areSaved !== false
  const isKept = canKeep && !credentials.username && !credentials.password
  const areMissing = (!credentials.username || !credentials.password) && !isKept && !areOnGitHub
  const change = (changed: Partial<FtpDeployment>) => setSettings({ ...settings, ...changed })

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setIsChecked(true)
    if (kind === 'ftp' && (areMissing || findFtpProblems(normalized).length > 0)) {
      // The marks appear with the next render.
      return void setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    }
    const isCustom = destination.workflow === 'custom'
    if (!window.confirm([...question(kind === 'ftp' ? normalized : null, destination.settings === null && destination.workflow !== 'missing'),
      ...(isCustom ? ['Un tecnico ha modificato il file che pubblica il sito: verrà sostituito e le sue modifiche resteranno solo nella cronologia di GitHub.'] : [])].join('\n\n'))) return
    const next: DestinationChange = {
      settings: kind === 'ftp' ? normalized : null, credentials: isKept || areOnGitHub ? null : credentials,
      areCredentialsOnGitHub: areOnGitHub, replaceWorkflow: isCustom,
    }
    setError(null)
    setIsSaving(true)
    try {
      const { areSecretsLeft } = await run({ type: 'change-destination', change: next })
      const isSame = destination.workflow === 'bro' && JSON.stringify(destination.settings) === JSON.stringify(next.settings)
      onClose(areSecretsLeft ? <SecretsLeft />
        : <p>{!isSame ? 'Destinazione salvata. La pubblicazione parte subito.'
          : next.credentials ? 'Credenziali salvate. Se l’ultima pubblicazione non è riuscita, puoi ripeterla da “Stato del sito”.' : 'La destinazione non è cambiata.'}</p>)
    } catch (cause) {
      const code = cause instanceof CmsError ? cause.code : 'unknown'
      setIsRefused(code === 'secrets-permission')
      const isBeforeSaving = ['secrets-permission', 'workflow-changed', 'credentials-required', 'destination-invalid'].includes(code)
      setStoppedServer(current && next.settings && next.credentials && current.server !== next.settings.server && !isBeforeSaving ? current.server : null)
      setError(cause)
      // Show what changed on GitHub, so that the next attempt asks for the right confirmations.
      await run({ type: 'open' }).catch(() => undefined)
      setIsSaving(false)
    }
  }

  const field = (id: FtpField, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <label>
      {label}
      <input className="input" aria-invalid={problems.includes(id)} {...props} />
      {hint && <span className="secondary">{hint}</span>}
      {problems.includes(id) && <span className="field-problem">{problemText[id]}</span>}
    </label>
  )
  const credential = (id: 'username' | 'password', label: string, type: string) => (
    <label>
      {label}
      <input
        className="input" type={type} autoComplete={type === 'password' ? 'new-password' : 'off'} value={credentials[id]} disabled={areOnGitHub}
        aria-invalid={isChecked && areMissing && !credentials[id]} aria-describedby={isChecked && areMissing ? 'credentials-problem' : undefined}
        onChange={(event) => setCredentials({ ...credentials, [id]: event.target.value })}
      />
    </label>
  )

  return (
    <form ref={form} className="form" noValidate onSubmit={submit} inert={isLocked}>
      <label>
        Pubblica su
        <select className="input" autoFocus value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
          <option value="pages">GitHub Pages</option>
          <option value="ftp">Server FTP</option>
        </select>
      </label>
      {kind === 'ftp' && (
        <>
          <p className="secondary">Trovi questi dati nel pannello del tuo hosting. A parte nome utente e password, li vede chiunque possa leggere il repository.</p>
          {field('server', 'Server', { value: settings.server, onChange: (event) => change({ server: event.target.value }) })}
          <label>
            Connessione
            <select className="input" value={settings.protocol} onChange={(event) => change({ protocol: event.target.value as FtpDeployment['protocol'] })}>
              <option value="ftps">Cifrata (FTPS), consigliata</option>
              <option value="ftp">Non cifrata (FTP)</option>
            </select>
          </label>
          {settings.protocol === 'ftp' && <p className="notice">Senza cifratura la password attraversa la rete in chiaro. Usala solo se l’hosting non offre FTPS.</p>}
          {field('port', 'Porta', {
            type: 'number', min: 1, max: 65535, value: Number.isNaN(settings.port) ? '' : settings.port, onChange: (event) => change({ port: event.target.valueAsNumber }),
          })}
          {field('directory', 'Cartella sul server', { value: settings.directory, onChange: (event) => change({ directory: event.target.value }) }, 'La cartella pubblica del sito, spesso /public_html/, /www/ o /.')}
          {field('siteUrl', 'Indirizzo del sito', { type: 'url', value: settings.siteUrl, onChange: (event) => change({ siteUrl: event.target.value }) })}
          {canKeep && !areOnGitHub && <p className="secondary">Le credenziali restano quelle salvate su GitHub, se non ne indichi altre.</p>}
          {credential('username', 'Nome utente', 'text')}
          {credential('password', 'Password', 'password')}
          {isChecked && areMissing && <span className="field-problem" id="credentials-problem">Indica nome utente e password.</span>}
        </>
      )}
      {error !== null && <ErrorMessage error={error} />}
      {kind === 'ftp' && isRefused && <SecretsHelp isDone={areOnGitHub} onDone={setAreOnGitHub} />}
      {stoppedServer && (
        <p className="notice">
          Le credenziali su GitHub possono essere già quelle del nuovo server. In questo caso la pubblicazione su {stoppedServer} resta ferma finché non riesci a salvare
          questa destinazione o non salvi di nuovo le credenziali di {stoppedServer}.
        </p>
      )}
      <div className="actions">
        <button type="submit" className="btn-primary">{isSaving ? <LoaderMark /> : <Save />}{isSaving ? 'Salvataggio...' : 'Salva destinazione'}</button>
        <button type="button" className="btn-secondary" onClick={() => onClose(null)}><X />Annulla</button>
      </div>
    </form>
  )
}

/** What the User confirms. `isOnPages` tells that a copy of the Site stays there. */
function question(settings: FtpDeployment | null, isOnPages: boolean): string[] {
  if (!settings) return ['Pubblicare il sito su GitHub Pages? I file già caricati su un server FTP restano al loro posto, mentre le credenziali salvate verranno eliminate.']
  return [
    `Pubblicare il sito su ${settings.server}, nella cartella ${settings.directory}?`,
    'I file con gli stessi nomi verranno sostituiti, gli altri non verranno toccati. Le modifiche ancora da pubblicare non sono comprese.',
    ...(isOnPages ? ['La copia su GitHub Pages resta online finché non la disattivi nelle impostazioni del repository.'] : []),
  ]
}

/** The token was not allowed to delete the credentials. */
function SecretsLeft() {
  const { owner, name } = useContent()
  return (
    <p className="notice">
      Destinazione salvata, ma il token non può eliminare le credenziali del server FTP. Elimina i secret {ftpSecrets.username}, {ftpSecrets.password} e, se c’è, {ftpServerSecret} nelle
      {' '}<a href={`https://github.com/${owner}/${name}/settings/secrets/actions`} target="_blank" rel="noreferrer">impostazioni del repository</a>.
    </p>
  )
}

/** Two ways to continue with a token that cannot save secrets. */
function SecretsHelp({ isDone, onDone }: { isDone: boolean; onDone(isDone: boolean): void }) {
  const { owner, name } = useContent()
  return (
    <div className="notice">
      <p>Puoi continuare in due modi:</p>
      <ul>
        <li>
          apri il token nelle <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noreferrer">impostazioni di GitHub</a>, aggiungi il permesso
          {' '}<strong>Secrets: Read and write</strong> e salva di nuovo qui;
        </li>
        <li>
          crea tu i secret <strong>{ftpSecrets.username}</strong> e <strong>{ftpSecrets.password}</strong> nelle
          {' '}<a href={`https://github.com/${owner}/${name}/settings/secrets/actions`} target="_blank" rel="noreferrer">impostazioni del repository</a>. Se c’è già {ftpServerSecret}, eliminalo:
          indica il server delle credenziali precedenti.
        </li>
      </ul>
      <label className="checkbox">
        <input type="checkbox" checked={isDone} onChange={(event) => onDone(event.target.checked)} />
        <span>Ho creato i due secret su GitHub</span>
      </label>
    </div>
  )
}
