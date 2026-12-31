import { Bot, CloudUpload, Files, Languages, ListTree, PanelLeftClose, PanelLeftOpen, Signpost, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode, type Ref } from 'react'
import { NavLink } from 'react-router-dom'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useContent } from './contentContext'

interface SiteNavProps { assistantButton: Ref<HTMLButtonElement>; onAssistant(): void }

/** Sections of a Site, as icons. Beside the content, the names open over it on hover (see App.css) or stay open on request. */
export function SiteNav({ assistantButton, onAssistant }: SiteNavProps) {
  const { view, baseUrl, isAssistantOpen } = useContent()
  const { changes, menuProblems, redirectProblems, languages } = view
  const [wantsOpen, setWantsOpen] = useState(false)
  const isBesideContent = useMediaQuery('(min-width:768px)')
  const isPinned = wantsOpen && isBesideContent

  const section = (path: string, label: string, Icon: LucideIcon, badge?: ReactNode) => (
    <NavLink to={`${baseUrl}/${path}`} title={isBesideContent ? undefined : label}>
      <Icon /><span className="site-nav-name">{label}</span>{badge}
    </NavLink>
  )
  const problems = (count: number) => count > 0 && <span className="badge badge-problem" aria-label={`${count} da correggere`}>{count}</span>

  return (
    <nav className={isPinned ? 'site-nav' : 'site-nav is-collapsed'} aria-label="Gestione del sito">
      <div className="site-nav-sections">
        {section('pages', 'Pagine', Files)}
        {section('menus', 'Menu', ListTree, problems(menuProblems))}
        {section('redirects', 'Redirect', Signpost, problems(redirectProblems))}
        {/* Contents above, configuration of the Site below. */}
        <hr />
        {section('languages', 'Lingue', Languages, languages === 'invalid' && <span className="badge badge-problem" aria-label="Da correggere">!</span>)}
        {section('publishing', 'Pubblicazione', CloudUpload, changes.length > 0 && <span className="badge badge-changes" aria-label={`${changes.length} da pubblicare`}>{changes.length}</span>)}
        <hr />
        <button type="button" ref={assistantButton} title={isBesideContent ? undefined : 'Assistente'} aria-expanded={isAssistantOpen} onClick={onAssistant}>
          <Bot /><span className="site-nav-name">Assistente</span>
        </button>
      </div>
      {isBesideContent && (
        <button type="button" onClick={() => setWantsOpen(!isPinned)}>
          {isPinned ? <><PanelLeftClose /><span>Riduci il menu</span></> : <><PanelLeftOpen /><span>Tieni aperto il menu</span></>}
        </button>
      )}
    </nav>
  )
}
