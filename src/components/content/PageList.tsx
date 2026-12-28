import { ChevronDown, ChevronRight, CornerDownRight, FilePlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { isValidSlug, pageAddress } from '../../content/pageDocument'
import type { PageView } from '../../content/contentView'
import { buildPageTree, flattenTree, lastSegment, parentSlug, type PageNode } from '../../content/pageTree'
import { useContent } from './contentContext'
import { countText, languageText } from './contentText'
import { LanguageTabs } from './LanguageTabs'
import { newPagePath } from './newPagePath'
import { homeOf, useSiteLanguage } from './useSiteLanguage'

const stateText: Record<PageView['state'], string | null> = { published: null, new: 'Nuova', modified: 'Modificata' }

export function PageList() {
  const { view, baseUrl } = useContent()
  const { language, languages } = useSiteLanguage()
  const navigate = useNavigate()
  const pages = view.pages.filter((page) => page.language === language)
  const create = (parent?: string, name?: string) => navigate(`${baseUrl}/${newPagePath({ language, languages, parent, name })}`)

  return (
    <section>
      <div className="page-heading">
        <h3>Pagine</h3>
        <button type="button" className="btn-primary" onClick={() => create()}><FilePlus />Nuova pagina</button>
      </div>
      <LanguageTabs />
      {pages.length === 0 && (language && languages && language !== languages.default
        ? (
          <p>
            Non ci sono ancora pagine in {languageText(language)}. Apri una pagina in {languageText(languages.default)} e scegli “Crea traduzione”,
            oppure creane una nuova con “Nuova pagina”.
          </p>
        )
        : <p>Non ci sono ancora pagine gestite da Bro. Creane una con “Nuova pagina”.</p>)}
      <PageLevel nodes={buildPageTree(pages, homeOf(language, languages))} onCreate={create} />
    </section>
  )
}

interface PageLevelProps {
  nodes: PageNode<PageView>[]
  /** Without a `name`, the address follows the title. */
  onCreate(parent: string, name?: string): void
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
          onCreate(slug)
        }
        return (
          <li key={slug}>
            <div className="tree-row">
              {children.length === 0 ? <span className="tree-spacer" /> : (
                <button
                  type="button" className="btn-icon" aria-expanded={!isCollapsed} aria-label={`Sottopagine di ${title}`}
                  title={isCollapsed ? 'Mostra le sottopagine' : 'Nascondi le sottopagine'} onClick={() => togglePage(slug)}
                >{isCollapsed ? <ChevronRight /> : <ChevronDown />}</button>
              )}
              {page
                ? <Link className="site-item" to={`${baseUrl}/pages/${slug}`}><PageSummary page={page} title={title} /></Link>
                : (
                  <div className="site-item">
                    <span className="site-name"><strong>{title}</strong><span className="secondary">{address}</span></span>
                    {view.developerPages.includes(address)
                      ? <span className="secondary">Pagina del sito</span>
                      : <button type="button" className="btn-secondary" aria-label={`Crea pagina ${address}`} onClick={() => onCreate(parentSlug(slug), lastSegment(slug))}><FilePlus />Crea pagina</button>}
                  </div>
                )}
              {slug !== homeOf(page?.language, view.languages) && isValidSlug(slug) && (
                <button type="button" className="btn-icon" title="Aggiungi sottopagina" aria-label={`Aggiungi sottopagina a ${title}`} onClick={addSubpage}><CornerDownRight /></button>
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
