import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isValidSlug, pageAddress, slugify } from '../../content/pageDocument'
import type { PageView } from '../../content/contentView'
import { buildPageTree, flattenTree, joinSlug, lastSegment, parentSlug, type PageNode } from '../../content/pageTree'
import { ErrorMessage } from '../ErrorMessage'
import { AddressFields } from './AddressFields'
import { useContent } from './contentContext'
import { countText, languageText } from './contentText'
import { LanguageTabs } from './LanguageTabs'
import { firstLevel, homeOf, useSiteLanguage } from './useSiteLanguage'

const stateText: Record<PageView['state'], string | null> = { published: null, new: 'Nuova', modified: 'Modificata' }

export function PageList() {
  const { view } = useContent()
  const { language, languages } = useSiteLanguage()
  const root = firstLevel(language, languages)
  const pages = view.pages.filter((page) => page.language === language)
  /** Address proposed to the form of a new Page; null while it is closed. */
  const [draft, setDraft] = useState<{ language?: string; parent: string; name: string | null } | null>(null)
  // The proposed address belongs to the language that was shown.
  if (draft && draft.language !== language) setDraft(null)

  return (
    <section>
      <div className="page-heading">
        <h3>Pagine</h3>
        {!draft && <button type="button" className="btn-primary" onClick={() => setDraft({ language, parent: root, name: null })}>Nuova pagina</button>}
      </div>
      <LanguageTabs />
      {draft && <NewPageForm key={joinSlug(draft.parent, draft.name ?? '')} language={language} initialParent={draft.parent} initialName={draft.name} onCancel={() => setDraft(null)} />}
      {pages.length === 0 && !draft && (language && languages && language !== languages.default
        ? (
          <p>
            Non ci sono ancora pagine in {languageText(language)}. Apri una pagina in {languageText(languages.default)} e scegli “Crea traduzione”,
            oppure creane una nuova con “Nuova pagina”.
          </p>
        )
        : <p>Non ci sono ancora pagine gestite da Bro. Creane una con “Nuova pagina”.</p>)}
      <PageLevel nodes={buildPageTree(pages, homeOf(language, languages))} onCreate={(parent, name) => setDraft({ language, parent, name })} />
    </section>
  )
}

interface PageLevelProps {
  nodes: PageNode<PageView>[]
  /** `name` is null when it follows the title. */
  onCreate(parent: string, name: string | null): void
}

function PageLevel({ nodes, onCreate }: PageLevelProps) {
  const { view, baseUrl, collapsedPages, togglePage } = useContent()
  return (
    <ul className="site-list page-tree">
      {nodes.map(({ slug, page, children }) => {
        const title = page ? page.title || 'Senza titolo' : lastSegment(slug)
        const address = pageAddress(slug, view.pagesPrefix)
        const isCollapsed = collapsedPages.has(slug)
        const addSubpage = () => {
          if (isCollapsed) togglePage(slug)
          onCreate(slug, null)
        }
        return (
          <li key={slug}>
            <div className="tree-row">
              {children.length === 0 ? <span className="tree-spacer" /> : (
                <button
                  type="button" className="btn-icon" aria-expanded={!isCollapsed} aria-label={`Sottopagine di ${title}`}
                  title={isCollapsed ? 'Mostra le sottopagine' : 'Nascondi le sottopagine'} onClick={() => togglePage(slug)}
                >{isCollapsed ? '▸' : '▾'}</button>
              )}
              {page
                ? <Link className="site-item" to={`${baseUrl}/pages/${slug}`}><PageSummary page={page} title={title} /></Link>
                : (
                  <div className="site-item site-item-disabled">
                    <span className="site-name"><strong>{title}</strong><span className="secondary">{address}</span></span>
                    {view.developerPages.includes(address)
                      ? <span className="secondary">Pagina del sito</span>
                      : <button type="button" className="btn-secondary" aria-label={`Crea pagina ${address}`} onClick={() => onCreate(parentSlug(slug), lastSegment(slug))}>Crea pagina</button>}
                  </div>
                )}
              {slug !== homeOf(page?.language, view.languages) && isValidSlug(slug) && (
                <button type="button" className="btn-icon" title="Aggiungi sottopagina" aria-label={`Aggiungi sottopagina a ${title}`} onClick={addSubpage}>+</button>
              )}
            </div>
            {children.length > 0 && (isCollapsed
              ? <CollapsedSummary nodes={children} />
              : <PageLevel nodes={children} onCreate={onCreate} />)}
          </li>
        )
      })}
    </ul>
  )
}

/** Tells that something needs attention inside a collapsed branch. */
function CollapsedSummary({ nodes }: { nodes: PageNode<PageView>[] }) {
  const pages = flattenTree(nodes).flatMap(({ page }) => (page ? [page] : []))
  const toCorrect = pages.filter(({ error, problems, overriddenBy }) => error !== null || problems.length > 0 || overriddenBy).length
  return (
    <p className="tree-summary secondary">
      {countText(pages.length, 'sottopagina', 'sottopagine')}{toCorrect > 0 && <span className="badge badge-problem">{toCorrect} da controllare</span>}
    </p>
  )
}

function PageSummary({ page, title }: { page: PageView; title: string }) {
  const missing = Object.entries(page.translations).filter(([, translation]) => translation === null).map(([code]) => languageText(code))
  return (
    <>
      <span className="site-name">
        <strong>{title}</strong><span className="secondary">{page.address}</span>
        {missing.length > 0 && <span className="secondary">Da tradurre in: {missing.join(', ')}</span>}
      </span>
      <span className="badges">
        {page.error !== null && <span className="badge badge-problem">Non leggibile</span>}
        {page.problems.length > 0 && <span className="badge badge-problem">{countText(page.problems.length, 'problema', 'problemi')}</span>}
        {page.overriddenBy && <span className="badge badge-problem">Sostituita dal codice del sito</span>}
        {stateText[page.state] && <span className="badge badge-adoptable">{stateText[page.state]}</span>}
      </span>
    </>
  )
}

interface NewPageFormProps { language?: string; initialParent: string; initialName: string | null; onCancel(): void }

function NewPageForm({ language, initialParent, initialName, onCancel }: NewPageFormProps) {
  const { view, run, baseUrl } = useContent()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [parent, setParent] = useState(initialParent)
  // Null until the User edits the address: until then it follows the title.
  const [customName, setCustomName] = useState(initialName)
  const [isHome, setIsHome] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const root = firstLevel(language, view.languages)
  const home = homeOf(language, view.languages)
  const homeAddress = pageAddress(home, view.pagesPrefix)
  const hasHome = view.developerPages.includes(homeAddress) || view.pages.some(({ slug }) => slug === home)
  const name = customName ?? slugify(title)
  const slug = isHome ? home : joinSlug(parent, name)

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await run({ type: 'create-page', title, slug, language })
      navigate(`${baseUrl}/pages/${slug}`)
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <form className="card form" onSubmit={create}>
      <h4>Nuova pagina</h4>
      <label>Titolo<input className="input" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      {!isHome && <AddressFields language={language} parent={parent} name={name} onParentChange={setParent} onNameChange={setCustomName} />}
      {!hasHome && initialParent === root && (
        <label className="checkbox">
          <input type="checkbox" checked={isHome} onChange={(event) => setIsHome(event.target.checked)} />
          È la pagina iniziale{root ? ` in ${languageText(root)}` : view.pagesPrefix && ` di ${homeAddress}`}
        </label>
      )}
      {(isHome || name) && <p className="secondary address-preview">La pagina sarà pubblicata in {pageAddress(slug, view.pagesPrefix)}</p>}
      {error !== null && <ErrorMessage error={error} />}
      <div className="actions">
        <button type="submit" className="btn-primary" disabled={!title.trim() || (!isHome && !name)}>Crea pagina</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  )
}
