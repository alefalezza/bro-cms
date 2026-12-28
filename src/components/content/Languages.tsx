import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Languages as LanguagesIcon, Pencil, Plus, PowerOff, Save, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { findTranslationConflicts, isLanguageCode, languageOf, parseLanguages, type LanguageSettings } from '../../../site/bro/astro/languages'
import { CmsError } from '../../cmsError'
import { layoutPath } from '../../content/broLayout'
import { pageAddress } from '../../content/pageDocument'
import { ErrorMessage } from '../ErrorMessage'
import { LoaderMark } from '../Loader'
import { useContent } from './contentContext'
import { countText, languageLabel, languageText } from './contentText'
import { TranslationConflicts } from './TranslationConflicts'
import { firstLevel, homeOf, languageQuery } from './useSiteLanguage'

/** Lets the User offer the Site in several languages. */
export function Languages() {
  const { view, run, isLocked, baseUrl } = useContent()
  const { languages } = view
  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [isTurningOff, setIsTurningOff] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  useEffect(() => {
    if (wasEditing.current && !isEditing) editButton.current?.focus()
    wasEditing.current = isEditing
  }, [isEditing])

  const turnOff = async () => {
    if (!window.confirm(turnOffQuestion)) return
    setMessage(null)
    setError(null)
    setIsTurningOff(true)
    try {
      await run({ type: 'change-languages', languages: null })
      setMessage('Lingue disattivate. La pubblicazione parte subito.')
    } catch (cause) {
      setError(cause)
    } finally {
      setIsTurningOff(false)
    }
  }
  const settings = languages === 'invalid' ? null : languages
  const areFilesOld = settings !== null && (view.languageLayout === 'outdated' || view.languageAdapterUpdates.length > 0)

  return (
    <section>
      <div className="page-heading"><h3>Lingue</h3></div>
      {languages === 'invalid' && (
        <p className="notice">
          Le impostazioni delle lingue nel sito non sono valide: probabilmente un tecnico ha modificato bro/config.json. Finché non le salvi di nuovo puoi modificare le pagine,
          ma non pubblicarle.
        </p>
      )}
      {languages === null && (
        <p>
          Il sito ha una sola lingua. Se ne attivi altre, ogni pagina può avere una traduzione con il proprio indirizzo, ogni lingua può avere i propri menu
          e i visitatori possono passare da una lingua all’altra. Gli indirizzi delle pagine che hai già non cambiano.
        </p>
      )}
      {settings && !isEditing && (
        <ul className="site-list" aria-label="Lingue del sito">
          {[settings.default, ...settings.others].map((code) => (
            <li className="site-item" key={code}>
              <span className="site-name">
                <strong>{languageLabel(code)}</strong><span className="secondary">{pageAddress(homeOf(code, settings), view.pagesPrefix)}</span>
              </span>
              <span className="badges">
                {code === settings.default && <span className="badge">Predefinita</span>}
                <Link to={`${baseUrl}/pages${languageQuery(code, settings)}`}>{countText(view.pages.filter(({ language }) => language === code).length, 'pagina', 'pagine')}</Link>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!isEditing && areFilesOld && <p className="notice">Alcuni file del sito non gestiscono ancora le lingue: scegli “Modifica le lingue” e salva per aggiornarli.</p>}
      <div role="status">{message && <p>{message}</p>}</div>
      {error !== null && <ErrorMessage error={error} />}
      {isEditing
        ? <LanguagesForm initial={settings} onClose={(result) => { setMessage(result); setIsEditing(false) }} />
        : (
          <div className="actions">
            <button ref={editButton} type="button" className="btn-primary" disabled={isLocked} onClick={() => { setMessage(null); setError(null); setIsEditing(true) }}>
              {settings ? <Pencil /> : <LanguagesIcon />}
              {settings ? 'Modifica le lingue' : languages === 'invalid' ? 'Imposta di nuovo le lingue' : 'Attiva le lingue'}
            </button>
            {languages !== null && <button type="button" className="btn-danger" disabled={isLocked} onClick={turnOff}>{isTurningOff ? <LoaderMark /> : <PowerOff />}Disattiva le lingue</button>}
          </div>
        )}
      {(languages !== null || isEditing) && <LayoutHelp />}
    </section>
  )
}

const turnOffQuestion = [
  'Disattivare le lingue?',
  'Tutte le pagine restano online ai loro indirizzi, ma quelle tradotte diventano pagine normali: i visitatori non vedono più i collegamenti tra le traduzioni, né i menu nelle altre lingue.',
  'Niente viene eliminato: se riattivi le stesse lingue, traduzioni e menu tornano come prima.',
].join('\n\n')

interface LanguagesFormProps { initial: LanguageSettings | null; onClose(message: string | null): void }

function LanguagesForm({ initial, onClose }: LanguagesFormProps) {
  const { view, run, isLocked, baseUrl } = useContent()
  const [main, setMain] = useState(initial?.default ?? 'it')
  /** Each with a key, so that removing one keeps the others as they are. */
  const [others, setOthers] = useState(() => (initial?.others ?? ['']).map((code, key) => ({ key, code })))
  const nextKey = useRef(others.length)
  const addButton = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState<unknown>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  /** Settings of the last attempt, to explain why they were refused. */
  const [refused, setRefused] = useState<LanguageSettings | null>(null)

  const settings: LanguageSettings = { default: main, others: others.map(({ code }) => code).filter(Boolean) }
  const codes = [...new Set([main, ...settings.others])].filter(isLanguageCode)
  const updates = view.languageAdapterUpdates
  const files = [...updates.map(({ path }) => path), ...(view.languageLayout === 'outdated' ? [layoutPath] : [])]
  const custom = updates.filter(({ isCustom }) => isCustom).map(({ path }) => path)

  const edited = () => {
    setProblem(null)
    setError(null)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    edited()
    const found = findProblem(settings)
    if (found) return setProblem(found)
    const blank = others.findIndex(({ code }) => !code)
    if (blank !== -1) return setProblem(`Scegli la lingua ${blank + 2} oppure toglila.`)
    // There would be nothing to commit.
    if (files.length === 0 && initial && [main, ...settings.others].join() === [initial.default, ...initial.others].join()) return onClose('Le lingue non sono cambiate.')
    if (custom.length > 0 && !window.confirm(`Un tecnico ha modificato questi file di Bro nel sito: ${custom.join(', ')}. Per usare le lingue vanno sostituiti e le sue modifiche resteranno solo nella cronologia di GitHub. Sostituirli e salvare?`)) return
    setIsSaving(true)
    try {
      await run({ type: 'change-languages', languages: settings, replaceAdapter: custom.length > 0 })
      onClose('Lingue salvate. La pubblicazione parte subito.')
    } catch (cause) {
      setRefused(settings)
      setError(cause)
      // Show what changed on GitHub, so that the next attempt starts from there.
      await run({ type: 'open' }).catch(() => undefined)
      setIsSaving(false)
    }
  }
  const unlink = async (slug: string) => {
    try {
      await run({ type: 'unlink-translation', slug })
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <form className="card form" onSubmit={submit} inert={isLocked}>
      <LanguageField label="Lingua predefinita" value={main} hint="La lingua delle pagine che hai già." autoFocus onChange={(code) => { edited(); setMain(code) }} />
      <fieldset className="list-field">
        <legend>Altre lingue</legend>
        {others.map(({ key, code }, index) => (
          <div className="language-choice" key={key}>
            <LanguageField
              label={`Lingua ${index + 2}`} value={code}
              onChange={(next) => { edited(); setOthers(others.map((other) => (other.key === key ? { key, code: next } : other))) }}
            />
            <button
              type="button" className="btn-secondary" aria-label={`Togli ${code ? languageText(code) : `lingua ${index + 2}`}`}
              onClick={() => { edited(); setOthers(others.filter((other) => other.key !== key)); addButton.current?.focus() }}
            ><Trash2 />Togli</button>
          </div>
        ))}
        <button ref={addButton} type="button" className="btn-secondary" onClick={() => { edited(); setOthers([...others, { key: nextKey.current++, code: '' }]) }}><Plus />Aggiungi lingua</button>
      </fieldset>

      <div>
        <p>Gli indirizzi saranno così:</p>
        <ul className="file-list">
          {codes.map((code) => {
            const count = view.pages.filter(({ slug }) => languageOf(slug, settings) === code).length
            return (
              <li key={code}>
                {languageLabel(code)}: {pageAddress([firstLevel(code, settings), 'esempio'].filter(Boolean).join('/'), view.pagesPrefix)}
                {' '}({count === 0 ? 'nessuna pagina esistente' : countText(count, 'pagina esistente', 'pagine esistenti')})
              </li>
            )
          })}
        </ul>
      </div>
      {files.length > 0 && (
        <p className="notice">
          Bro aggiornerà nel sito questi file: {files.join(', ')}.
          {custom.length > 0 && ' Un tecnico ne ha modificati alcuni: prima di sostituirli ti verrà chiesta conferma.'}
        </p>
      )}
      <p className="secondary">Le lingue vengono salvate subito nel sito. Le modifiche ancora da pubblicare non sono comprese.</p>

      {problem && <p className="field-problem" role="alert">{problem}</p>}
      {error !== null && <Refusal error={error} settings={refused} baseUrl={baseUrl} onUnlink={unlink} />}
      <div className="actions">
        <button type="submit" className="btn-primary">{isSaving ? <LoaderMark /> : <Save />}{isSaving ? 'Salvataggio...' : 'Salva lingue'}</button>
        <button type="button" className="btn-secondary" onClick={() => onClose(null)}><X />Annulla</button>
      </div>
    </form>
  )
}

function findProblem(settings: LanguageSettings): string | null {
  const all = [settings.default, ...settings.others]
  const invalid = all.find((code) => !isLanguageCode(code))
  if (invalid !== undefined) return invalid ? `“${invalid}” non è un codice di lingua valido: usa codici come en, pt-br o zh-hant.` : 'Scegli la lingua predefinita.'
  if (settings.others.length === 0) return 'Aggiungi almeno un’altra lingua.'
  const repeated = all.find((code, index) => all.indexOf(code) !== index)
  if (repeated !== undefined) return `Hai scelto due volte la stessa lingua: ${languageText(repeated)}.`
  return parseLanguages(settings) ? null : 'Le lingue non sono valide.'
}

interface RefusalProps { error: unknown; settings: LanguageSettings | null; baseUrl: string; onUnlink(slug: string): void }

/** Explains why the settings were not saved and how to continue. */
function Refusal({ error, settings, baseUrl, onUnlink }: RefusalProps) {
  const { view } = useContent()
  const code = error instanceof CmsError ? error.code : null
  if (code === 'language-in-use') {
    const [language, count] = (error as CmsError).message.split(': ')
    if (!view.pages.some((page) => page.language === language)) {
      return (
        <div className="error-message" role="alert">
          <p>
            Le pagine in {languageText(language)} sono ancora nel sito pubblicato: qui le hai già eliminate.
            {' '}<Link to={`${baseUrl}/publishing`}>Pubblica le modifiche</Link>, poi salva di nuovo le lingue.
          </p>
        </div>
      )
    }
    return (
      <div className="error-message" role="alert">
        <p>
          Non puoi togliere questa lingua dalle altre: in {languageText(language)} {Number(count) === 1 ? 'c’è ancora 1 pagina' : `ci sono ancora ${count} pagine`}.
          Prima <Link to={`${baseUrl}/pages${languageQuery(language, view.languages)}`}>{Number(count) === 1 ? 'eliminala' : 'eliminale'}</Link> e pubblica.
        </p>
      </div>
    )
  }
  if (code === 'menu-conflict') {
    return (
      <div className="error-message" role="alert">
        <p>Due menu della stessa lingua avrebbero lo stesso nome, “{(error as CmsError).message}”: prima <Link to={`${baseUrl}/menus`}>eliminane uno</Link> e pubblica.</p>
      </div>
    )
  }
  if (code !== 'translation-conflict') return <ErrorMessage error={error} />
  const refusedSlugs = (error as CmsError).message.split(', ')
  const unreadable = view.pages.filter(({ slug, document }) => !document && refusedSlugs.includes(slug)).map(({ slug }) => `bro/pages/${slug}.json`)
  if (unreadable.length > 0) {
    return (
      <div className="error-message" role="alert">
        <p>Alcune pagine risulterebbero traduzioni della stessa pagina nella stessa lingua, ma il loro file non è leggibile e va corretto da un tecnico: {unreadable.join(', ')}</p>
      </div>
    )
  }
  const conflicts = findTranslationConflicts(view.pages.map(({ slug, document }) => ({ slug, translationGroup: document?.translationGroup })), settings)
  return (
    <div role="alert">
      {conflicts.length > 0
        ? (
          <TranslationConflicts conflicts={conflicts} onUnlink={onUnlink}>
            Queste pagine risulterebbero traduzioni della stessa pagina nella stessa lingua. Scollega quelle di troppo, pubblica e salva di nuovo le lingue.
          </TranslationConflicts>
        )
        : (
          <p className="notice">
            Nel sito pubblicato alcune pagine risulterebbero traduzioni della stessa pagina nella stessa lingua. Le hai già scollegate qui:
            {' '}<Link to={`${baseUrl}/publishing`}>pubblica la modifica</Link>, poi salva di nuovo le lingue.
          </p>
        )}
    </div>
  )
}

/** Languages offered by name; any other can be chosen by its code. */
const offered = [
  'it', 'en', 'fr', 'de', 'es', 'pt', 'nl', 'pl', 'ro', 'sl', 'hr', 'sq', 'el', 'cs', 'hu', 'ru', 'uk', 'tr', 'ar', 'zh', 'ja', 'ko',
].sort((first, second) => languageText(first).localeCompare(languageText(second), 'it'))

interface LanguageFieldProps { label: string; value: string; hint?: string; autoFocus?: boolean; onChange(code: string): void }

function LanguageField({ label, value, hint, autoFocus, onChange }: LanguageFieldProps) {
  const [isByCode, setIsByCode] = useState(value !== '' && !offered.includes(value))
  return (
    <>
      <label>
        {label}
        <select
          className="input" autoFocus={autoFocus} value={isByCode ? 'code' : value}
          onChange={({ target }) => { setIsByCode(target.value === 'code'); onChange(target.value === 'code' ? '' : target.value) }}
        >
          <option value="" disabled>Scegli una lingua</option>
          {offered.map((code) => <option key={code} value={code}>{languageLabel(code)}</option>)}
          <option value="code">Un’altra: indica il codice</option>
        </select>
        {hint && <span className="secondary">{hint}</span>}
      </label>
      {isByCode && (
        <label>
          Codice di {label.toLowerCase()}
          <input className="input" autoCapitalize="none" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value.trim().toLowerCase().replaceAll('_', '-'))} />
          <span className="secondary">{isLanguageCode(value) ? languageLabel(value) : 'Due o tre lettere, come sv, con l’eventuale paese, come pt-br.'}</span>
        </label>
      )}
    </>
  )
}

const technicianLines = `---
import BroAlternates from '../../bro/astro/BroAlternates.astro'
import BroLanguages from '../../bro/astro/BroLanguages.astro'
import { getBroHome } from '../../bro/astro/content'
---
<html lang={page.language ?? 'it'}>
<!-- in <head> --> <BroAlternates page={page} />
<!-- in <body> --> <a href={getBroHome(page)}>…</a> <BroLanguages page={page} />`

const forwardPage = `Se ${layoutPath} usa un layout del progetto, deve passargli la pagina: <SiteLayout title={page.title} page={page}>.`

/** What only a developer can add to the layout of the project. */
function LayoutHelp() {
  const { view } = useContent()
  if (view.languageLayout === 'custom') {
    return (
      <div className="card">
        <h4>Per il tecnico</h4>
        <p>
          Il layout delle pagine di Bro ({layoutPath}), o un file di Bro che gli serve, è stato personalizzato, quindi Bro non lo modifica. Le pagine nelle altre lingue funzionano, ma per dichiarare la lingua
          e mostrare i collegamenti tra le traduzioni un tecnico deve aggiungere queste righe:
        </p>
        <pre className="code"><code>{technicianLines}</code></pre>
        <p className="secondary">{forwardPage} Le righe per html e head vanno allora in quel layout.</p>
      </div>
    )
  }
  if (!view.hasSiteLayout) return null
  return (
    <p className="secondary">
      Per indicare le traduzioni ai motori di ricerca e portare alla pagina iniziale di ogni lingua serve un tecnico. {forwardPage} In quel layout si possono poi
      usare BroAlternates e getBroHome.
    </p>
  )
}
