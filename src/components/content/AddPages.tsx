import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { MenuItem } from '../../../site/bro/astro/contract'
import { menuItemsForPages } from '../../content/menuTree'
import { buildPageTree, flattenTree, lastSegment, type PageNode } from '../../content/pageTree'
import { useContent } from './contentContext'
import { homeOf } from './useSiteLanguage'
import { countText } from './contentText'

interface AddPagesProps {
  items: MenuItem[]
  /** Only its Pages are offered; undefined when the Site has one language. */
  language?: string
  onAdd(items: MenuItem[]): void
  onCancel(): void
}

/** Chooses several Pages, which enter the menu with their hierarchy. */
export function AddPages({ items, language, onAdd, onCancel }: AddPagesProps) {
  const { view } = useContent()
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const tree = buildPageTree(view.pages.filter((page) => page.language === language), homeOf(language, view.languages))
  const used = new Set(linkedPages(items))

  const toggle = (node: PageNode, isChosen: boolean) => {
    const next = new Set(chosen)
    // Subpages follow the choice of their Page, but can then be excluded one by one.
    if (isChosen) flattenTree([node]).forEach(({ slug, page }) => page && next.add(slug))
    else next.delete(node.slug)
    setChosen(next)
  }

  const renderLevel = (nodes: PageNode[]) => (
    <ul className="page-choices">
      {nodes.map((node) => (
        <li key={node.slug}>
          {node.page
            ? (
              <label className="checkbox">
                <input type="checkbox" autoFocus={node === tree[0]} checked={chosen.has(node.slug)} onChange={(event) => toggle(node, event.target.checked)} />
                <span>{node.page.title || node.slug} <span className="secondary">{node.page.address}{used.has(node.slug) && ' · già nel menu'}</span></span>
              </label>
            )
            : <span className="secondary">{lastSegment(node.slug)}</span>}
          {node.children.length > 0 && renderLevel(node.children)}
        </li>
      ))}
    </ul>
  )

  return (
    <div className="add-pages" role="group" aria-label="Aggiungi pagine al menu">
      {tree.length === 0 ? <p className="secondary">Non ci sono pagine da aggiungere.</p> : renderLevel(tree)}
      <div className="actions">
        <button type="button" className="btn-primary" disabled={chosen.size === 0} onClick={() => onAdd(menuItemsForPages(tree, chosen))}>
          <Plus />
          {chosen.size === 0 ? 'Aggiungi' : `Aggiungi ${countText(chosen.size, 'pagina', 'pagine')}`}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}><X />Annulla</button>
      </div>
    </div>
  )
}

function linkedPages(items: MenuItem[]): string[] {
  return items.flatMap(({ slug, children }) => [...(slug === undefined ? [] : [slug]), ...linkedPages(children)])
}
