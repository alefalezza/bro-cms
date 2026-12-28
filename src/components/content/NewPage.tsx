import { FilePlus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { pageAddress, slugify } from '../../content/pageDocument'
import { joinSlug } from '../../content/pageTree'
import { ErrorMessage } from '../ErrorMessage'
import { AddressFields } from './AddressFields'
import { useContent } from './contentContext'
import { languageText } from './contentText'
import { nameParameter, parentParameter } from './newPagePath'
import { firstLevel, homeOf, languageQuery, useSiteLanguage } from './useSiteLanguage'

/** Screen that creates a Page. Its address proposes the language and where the Page goes. */
export function NewPage() {
  // Another proposal starts from an empty form.
  return <NewPageForm key={useLocation().search} />
}

function NewPageForm() {
  const { view, run, baseUrl } = useContent()
  const { language } = useSiteLanguage()
  const [parameters] = useSearchParams()
  const navigate = useNavigate()
  const root = firstLevel(language, view.languages)
  const list = `${baseUrl}/pages${languageQuery(language, view.languages)}`
  const proposedParent = parameters.get(parentParameter) || root
  const [title, setTitle] = useState('')
  const [parent, setParent] = useState(proposedParent)
  // Null until the User edits the address: until then it follows the title.
  const [customName, setCustomName] = useState(parameters.get(nameParameter))
  const [isHome, setIsHome] = useState(false)
  const [error, setError] = useState<unknown>(null)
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
      // Going back from the editor leads to the list, not to a form already used.
      navigate(`${baseUrl}/pages/${slug}`, { replace: true })
    } catch (cause) {
      setError(cause)
    }
  }

  return (
    <section>
      <Link to={list}>← Tutte le pagine</Link>
      <div className="page-heading"><h3>Nuova pagina{language && ` in ${languageText(language)}`}</h3></div>
      <form className="card form" onSubmit={create}>
        <label>Titolo<input className="input" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        {!isHome && <AddressFields language={language} parent={parent} name={name} onParentChange={setParent} onNameChange={setCustomName} />}
        {!hasHome && proposedParent === root && (
          <label className="checkbox">
            <input type="checkbox" checked={isHome} onChange={(event) => setIsHome(event.target.checked)} />
            È la pagina iniziale{root ? ` in ${languageText(root)}` : view.pagesPrefix && ` di ${homeAddress}`}
          </label>
        )}
        {(isHome || name) && <p className="secondary address-preview">La pagina sarà pubblicata in {pageAddress(slug, view.pagesPrefix)}</p>}
        {error !== null && <ErrorMessage error={error} />}
        <div className="actions">
          <button type="submit" className="btn-primary" disabled={!title.trim() || (!isHome && !name)}><FilePlus />Crea pagina</button>
          <button type="button" className="btn-secondary" onClick={() => navigate(list)}><X />Annulla</button>
        </div>
      </form>
    </section>
  )
}
