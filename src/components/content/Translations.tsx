import { useState, type FormEvent } from 'react'
import { FilePlus, Link2, Unlink, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { PageView } from '../../content/contentView'
import { pageAddress, slugify } from '../../content/pageDocument'
import { joinSlug, parentSlug } from '../../content/pageTree'
import { ErrorMessage } from '../ErrorMessage'
import { AddressFields } from './AddressFields'
import { pagePath, useContent } from './contentContext'
import { languageLabel, languageText } from './contentText'
import { useMoveFocus } from './useMoveFocus'
import { firstLevel, homeOf } from './useSiteLanguage'

/** Tells the editor of a Page that it has just been created as a translation. */
export interface NewTranslation { isNewTranslation: true; isOriginalChanged: boolean }

type Editing = { language: string; mode: 'create' | 'link' }

/** Translations of a Page, one row for each other language. */
export function Translations({ page }: { page: PageView }) {
  const { view, run, baseUrl, isLocked, unsaved } = useContent()
  const [editing, setEditing] = useState<Editing | null>(null)
  const [error, setError] = useState<unknown>(null)
  const { container, focus } = useMoveFocus<HTMLElement>()
  // The new Page would start from a content that the User no longer sees.
  const hasFailed = Boolean(unsaved[pagePath(page.slug)]?.error)

  /** The control in use disappears: continues from the first one of the same language. */
  const focusRow = (language: string) => focus(`[data-language="${language}"] :is(a, button)`)
  const unlink = async (slug: string, language: string) => {
    setError(null)
    try {
      await run({ type: 'unlink-translation', slug })
      focusRow(language)
    } catch (cause) {
      setError(cause)
    }
  }
  const close = () => {
    if (editing) focusRow(editing.language)
    setEditing(null)
  }
  const edit = (next: Editing) => {
    setError(null)
    setEditing(next)
  }

  return (
    <section ref={container} className="card" aria-label="Traduzioni">
      <h4>Traduzioni</h4>
      {error !== null && <ErrorMessage error={error} />}
      {hasFailed && <p className="notice">Alcune modifiche non sono ancora salvate in questo browser: salvale prima di creare una traduzione.</p>}
      <ul className="site-list">
        {Object.entries(page.translations).map(([language, slug]) => {
          const translation = view.pages.find((candidate) => candidate.slug === slug)
          const name = languageLabel(language)
          const candidates = view.pages.filter((candidate) => candidate.document && candidate.language === language && candidate.translations[page.language!] === null)
          const isEditing = editing?.language === language
          return (
            <li key={language}>
              <div className="site-item" role="group" aria-label={name} data-language={language}>
                <span className="site-name">
                  <strong>{name}</strong>
                  {translation
                    ? <span><Link to={`${baseUrl}/pages/${translation.slug}`}>{translation.title || translation.slug}</Link> <span className="secondary">{translation.address}</span></span>
                    : <span className="secondary">Non c’è ancora</span>}
                </span>
                <span className="badges">
                  {translation
                    ? <button type="button" className="btn-secondary" disabled={isLocked} onClick={() => unlink(translation.slug, language)}><Unlink />Scollega</button>
                    : !isEditing && (
                      <>
                        <button type="button" className="btn-secondary" disabled={isLocked || hasFailed} onClick={() => edit({ language, mode: 'create' })}><FilePlus />Crea traduzione</button>
                        {candidates.length > 0 && (
                          <button type="button" className="btn-secondary" disabled={isLocked} onClick={() => edit({ language, mode: 'link' })}><Link2 />Collega pagina esistente</button>
                        )}
                      </>
                    )}
                </span>
              </div>
              {isEditing && !translation && (editing.mode === 'create'
                ? <NewTranslationForm page={page} language={language} isBlocked={hasFailed} onCancel={close} />
                : <LinkForm page={page} candidates={candidates} onClose={close} />)}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface NewTranslationFormProps { page: PageView; language: string; isBlocked: boolean; onCancel(): void }

function NewTranslationForm({ page, language, isBlocked, onCancel }: NewTranslationFormProps) {
  const { view, run, baseUrl, isLocked } = useContent()
  const navigate = useNavigate()
  const isHome = page.slug === homeOf(page.language, view.languages)
  const [title, setTitle] = useState('')
  /** Below the translation of the parent, when there is one. */
  const [parent, setParent] = useState(() => {
    const above = view.pages.find(({ slug }) => slug === parentSlug(page.slug))
    return above?.translations[language] ?? firstLevel(language, view.languages)
  })
  // Null until the User edits the address: until then it follows the title.
  const [customName, setCustomName] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const name = customName ?? slugify(title)
  const slug = isHome ? homeOf(language, view.languages) : joinSlug(parent === 'index' ? '' : parent, name)

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      const { changes } = await run({ type: 'create-translation', source: page.slug, title, slug, language })
      // The first translation also writes the link in the original.
      const isOriginalChanged = page.state === 'published' && changes.some(({ path }) => path === pagePath(page.slug))
      navigate(`${baseUrl}/pages/${slug}`, { state: { isNewTranslation: true, isOriginalChanged } satisfies NewTranslation })
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <form className="card form" onSubmit={create}>
      <h4>Nuova traduzione in {languageText(language)}</h4>
      <label>Titolo<input className="input" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      {!isHome && <AddressFields language={language} parent={parent === 'index' ? '' : parent} name={name} onParentChange={setParent} onNameChange={setCustomName} />}
      {(isHome || name) && <p className="secondary address-preview">La pagina sarà pubblicata in {pageAddress(slug, view.pagesPrefix)}</p>}
      <p className="secondary">La nuova pagina parte dalle sezioni di questa, con il testo ancora da tradurre.</p>
      {error !== null && <ErrorMessage error={error} />}
      <div className="actions">
        <button type="submit" className="btn-primary" disabled={isLocked || isBlocked || !title.trim() || (!isHome && !name)}><FilePlus />Crea pagina</button>
        <button type="button" className="btn-secondary" onClick={onCancel}><X />Annulla</button>
      </div>
    </form>
  )
}

function LinkForm({ page, candidates, onClose }: { page: PageView; candidates: PageView[]; onClose(): void }) {
  const { run, isLocked } = useContent()
  const [chosen, setChosen] = useState('')
  const [error, setError] = useState<unknown>(null)

  const link = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await run({ type: 'link-translation', slug: page.slug, other: chosen })
      onClose()
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <form className="card form" onSubmit={link}>
      <label>
        Pagina da collegare
        <select className="input" autoFocus value={chosen} onChange={(event) => setChosen(event.target.value)}>
          <option value="" disabled>Scegli una pagina</option>
          {candidates.map(({ slug, title, address }) => <option key={slug} value={slug}>{title || slug} ({address})</option>)}
        </select>
      </label>
      {error !== null && <ErrorMessage error={error} />}
      <div className="actions">
        <button type="submit" className="btn-primary" disabled={isLocked || !chosen}><Link2 />Collega</button>
        <button type="button" className="btn-secondary" onClick={onClose}><X />Annulla</button>
      </div>
    </form>
  )
}
