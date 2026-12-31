import { useState, type FormEvent } from 'react'
import { Eye, FolderInput, Pencil, Trash2 } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import type { PageDocument, Section } from '../../../site/bro/astro/contract'
import type { PageView } from '../../content/contentView'
import { isBelow, joinSlug, lastSegment, parentSlug } from '../../content/pageTree'
import { changeLayout, findPageProblems, pageAddress } from '../../content/pageDocument'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { ErrorMessage } from '../ErrorMessage'
import { AddressFields } from './AddressFields'
import { PagePreview } from './PagePreview'
import { menusPath, pagePath, redirectsPath, useContent } from './contentContext'
import { countText, languageLabel, problemText } from './contentText'
import { addressKey } from '../../../site/bro/astro/redirects-contract'
import { SaveStatus } from './SaveStatus'
import { SectionList } from './SectionList'
import { useMoveFocus } from './useMoveFocus'
import { Translations, type NewTranslation } from './Translations'
import { firstLevel, languageQuery } from './useSiteLanguage'

/** Same width as in App.css: from here the preview fits beside the editor. */
const sideBySide = '(min-width:1200px)'
/** From here also the assistant fits. */
const besideAssistant = '(min-width:1600px)'

export function PageEditor() {
  const slug = (useParams()['*'] ?? '').replace(/\/$/, '')
  const { view, baseUrl, isAssistantOpen, closeAssistant } = useContent()
  const hasRoom = useMediaQuery(sideBySide)
  const isReplaced = !useMediaQuery(besideAssistant) && isAssistantOpen
  /** Null until the User opens or closes the preview: until then it follows the width of the window. */
  const [previewChoice, setPreviewChoice] = useState<boolean | null>(null)
  const isPreviewOpen = !isReplaced && (previewChoice ?? hasRoom)
  // The assistant has closed the preview: it comes back only where there is room for it.
  if (isReplaced && previewChoice) setPreviewChoice(null)
  const { container, focus } = useMoveFocus<HTMLElement>()
  /** The button in use disappears: continues from the opposite one. */
  const choosePreview = (isOpen: boolean) => {
    if (isOpen && isReplaced) closeAssistant()
    setPreviewChoice(isOpen)
    focus(isOpen ? '.preview [aria-label="Chiudi anteprima"]' : '.open-preview')
  }
  const page = view.pages.find((candidate) => candidate.slug === slug)
  const created = useLocation().state as NewTranslation | null

  return (
    <section ref={container} className={isPreviewOpen && page?.document ? 'with-preview' : undefined}>
      <div>
        <Link to={`${baseUrl}/pages${languageQuery(page?.language, view.languages)}`}>← Tutte le pagine</Link>
        {!page && <p>Questa pagina non esiste.</p>}
        {page && !page.document && (
          <div className="error-message" role="alert">
            <p>Il file della pagina non è leggibile e va corretto da un tecnico: bro/pages/{slug}.json ({page.error})</p>
          </div>
        )}
        {page?.document && (
          <>
            {!isPreviewOpen && <button type="button" className="btn-secondary open-preview" onClick={() => choosePreview(true)}><Eye />Mostra anteprima</button>}
            {created?.isNewTranslation && page.state === 'new' && (
              <p className="notice">
                Il testo è ancora quello della pagina originale: traducilo prima di pubblicare e controlla dove portano i suoi collegamenti.
                {created.isOriginalChanged && ' Anche la pagina originale risulta modificata, perché ora è collegata a questa.'}
              </p>
            )}
            <PageForm key={slug} page={page} saved={page.document} />
          </>
        )}
      </div>
      {isPreviewOpen && page?.document && <PagePreview key={slug} slug={slug} onClose={() => choosePreview(false)} />}
    </section>
  )
}

/** Every change is saved as a draft at once. */
function PageForm({ page, saved }: { page: PageView; saved: PageDocument }) {
  const { view, save, unsaved, isLocked } = useContent()
  const edit = unsaved[pagePath(page.slug)]?.action
  const document = edit?.type === 'save-page' ? edit.document : saved
  const problems = findPageProblems(document, view.definition)
  const layout = view.definition.layouts.find(({ name }) => name === document.layout)
  const pageProblems = [...page.problems.filter(({ code }) => code === 'invalid-address'), ...problems].filter(({ sectionId, code }) => sectionId === null && code !== 'required')

  const { previousAddress } = view.changes.find(({ path }) => path === pagePath(page.slug)) ?? {}
  const hasRedirect = previousAddress !== undefined
    && view.redirects?.some(({ from, slug }) => slug === page.slug && addressKey(from) === addressKey(previousAddress))

  // An edit not saved yet keeps the version it started from, even if a newer one has been read since.
  const base = edit ? edit.base : page.source
  const change = (next: PageDocument) => save({ type: 'save-page', slug: page.slug, document: next, base })
  const changeArea = (area: string, sections: Section[]) =>
    change({ ...document, areas: { ...document.areas, [area]: sections } })

  return (
    <>
      <div className="page-heading">
        <div><h3>{document.title || 'Senza titolo'}</h3><span className="secondary">{page.language && `${languageLabel(page.language)} · `}{page.address}</span></div>
        <SaveStatus path={pagePath(page.slug)} />
      </div>
      {page.overriddenBy && (
        <p className="notice">Il sito ha già una pagina a questo indirizzo ({page.overriddenBy}): i visitatori vedono quella, non questa.</p>
      )}
      {hasRedirect && <p className="notice">Dopo la pubblicazione, il vecchio indirizzo {previousAddress} porterà a questa pagina.</p>}
      {pageProblems.map(({ code, path }) => <p className="notice" key={`${code}-${path}`}>{problemText[code]}</p>)}
      {problems.some(({ code }) => code === 'unknown-area') && layout && (
        <p>
          <button type="button" className="btn-secondary" onClick={() => change(changeLayout(document, layout.name, view.definition))}>
            <FolderInput />Sposta quelle sezioni in “{layout.areas[0].label}”
          </button>
        </p>
      )}

      {/* Typing during an action such as publishing would be lost or refused. */}
      <div inert={isLocked}>
        <div className="card form">
          <label>
            Titolo della pagina
            <input
              className="input" value={document.title} aria-invalid={!document.title.trim()}
              onChange={(event) => change({ ...document, title: event.target.value })}
            />
            {!document.title.trim() && <span className="field-problem">{problemText.required}</span>}
          </label>
          {(view.definition.layouts.length > 1 || !layout) && (
            <label>
              Layout
              <select
                className="input" value={layout ? document.layout : ''}
                onChange={(event) => change(changeLayout(document, event.target.value, view.definition))}
              >
                {!layout && <option value="" disabled>Scegli un layout</option>}
                {view.definition.layouts.map(({ name, label }) => <option key={name} value={name}>{label}</option>)}
              </select>
            </label>
          )}
        </div>

        {layout?.areas.map(({ name, label }) => (
          <SectionList
            key={name} label={label} sections={document.areas[name] ?? []} problems={problems}
            onChange={(sections) => changeArea(name, sections)}
          />
        ))}
      </div>

      {page.language && <Translations page={page} />}
      <PageSettings page={page} />
    </>
  )
}

function PageSettings({ page }: { page: PageView }) {
  const { view, run, baseUrl, isLocked, unsaved } = useContent()
  // Moving and deleting also change menus and redirects: retrying an earlier save would undo that.
  const areListsUnsaved = unsaved[menusPath] !== undefined || unsaved[redirectsPath] !== undefined
  // Subpages move as well, so no Page can have unsaved text.
  const isUnsaved = Object.keys(unsaved).length > 0
  const hasFailed = Object.values(unsaved).some(({ error }) => error !== null)
  const subpages = view.pages.filter(({ slug }) => isBelow(slug, page.slug)).length
  const navigate = useNavigate()
  const [parent, setParent] = useState(parentSlug(page.slug))
  const [name, setName] = useState(lastSegment(page.slug))
  const slug = joinSlug(parent, name)
  const [error, setError] = useState<unknown>(null)
  const root = firstLevel(page.language, view.languages)
  /** The address of the home of a language is its code. */
  const isFixed = root !== '' && page.slug === root

  const move = async (event: FormEvent) => {
    event.preventDefault()
    if (subpages > 0 && !window.confirm(moveQuestion())) return
    setError(null)
    try {
      await run({ type: 'move-page', slug: page.slug, newSlug: slug })
      navigate(`${baseUrl}/pages/${slug}`, { replace: true })
    } catch (cause) {
      setError(cause)
    }
  }

  const moveQuestion = () => {
    const staying = view.developerPages.filter((address) => address !== page.address && address.startsWith(page.address))
    return [
      `Spostare la pagina “${page.title}” in ${pageAddress(slug, view.pagesPrefix)}? ${subpages === 1 ? 'Verrà spostata' : 'Verranno spostate'} anche ${countText(subpages, 'sottopagina', 'sottopagine')}.`,
      ...(staying.length > 0 ? [`Restano dove sono le pagine create nel codice del sito: ${staying.join(', ')}.`] : []),
    ].join('\n\n')
  }

  const remove = async () => {
    const redirects = view.redirects?.filter(({ slug }) => slug === page.slug).length ?? 0
    const redirectWarning = redirects > 0 ? ` Verrà eliminato anche ciò che vi porta: ${countText(redirects, 'redirect', 'redirect')}.` : ''
    // The Pages of a language are beside its home, not below it.
    const subpagesText = subpages > 0 && !isFixed ? ` ${subpages === 1 ? 'Resta al suo indirizzo' : 'Restano ai loro indirizzi'} ${countText(subpages, 'sottopagina', 'sottopagine')}.` : ''
    if (!window.confirm(`Eliminare la pagina “${page.title}”? Verranno tolte anche le voci di menu che la aprono.${redirectWarning}${subpagesText}`)) return
    setError(null)
    try {
      await run({ type: 'delete-page', slug: page.slug })
      navigate(`${baseUrl}/pages${languageQuery(page.language, view.languages)}`)
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <details className="card">
      <summary>{isFixed ? 'Eliminazione' : 'Indirizzo ed eliminazione'}</summary>
      <form className="form" onSubmit={move}>
        {isFixed ? <p className="secondary">Questa è la pagina iniziale della lingua: il suo indirizzo non cambia.</p> : <>
        <AddressFields language={page.language} parent={parent} name={name} moving={page.slug} onParentChange={setParent} onNameChange={setName} />
        <p className="secondary address-preview">
          Nuovo indirizzo: {pageAddress(slug, view.pagesPrefix)}. I menu si aggiornano da soli. Se la pagina è già pubblicata, il vecchio indirizzo continuerà a portare qui.
          {root === '' && ' “index” al primo livello è la pagina iniziale.'}
        </p>
        </>}
        {error !== null && <ErrorMessage error={error} />}
        {hasFailed && !isFixed && <p className="notice">Alcune modifiche non sono ancora salvate in questo browser: salvale prima di cambiare l’indirizzo.</p>}
        <div className="actions">
          {!isFixed && <button type="submit" className="btn-secondary" disabled={!name || slug === page.slug || isLocked || isUnsaved}><Pencil />Cambia indirizzo</button>}
          <button type="button" className="btn-danger" disabled={isLocked || areListsUnsaved} onClick={remove}><Trash2 />Elimina pagina</button>
        </div>
      </form>
    </details>
  )
}
