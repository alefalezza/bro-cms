import { useState, type FormEvent, type PointerEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronRight, Copy, CornerDownRight, ListPlus, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { menuLanguage, type Menu, type MenuItem } from '../../../site/bro/astro/contract'
import {
  addBelow, applyOperation, canApply, countMenuProblems, describePosition, findItemProblems, moveItem, newMenuItem, trackItems, translateMenu, updateItem,
  type ItemOperation, type ItemPath,
} from '../../content/menuTree'
import { slugify } from '../../content/pageDocument'
import { AddPages } from './AddPages'
import { menusPath, useContent } from './contentContext'
import { countText, languageLabel, languageText } from './contentText'
import { DestinationInput, type Destination } from './DestinationInput'
import { LanguageTabs } from './LanguageTabs'
import { SaveStatus } from './SaveStatus'
import { useItemDrag } from './useItemDrag'
import { useMoveFocus } from './useMoveFocus'
import { useSiteLanguage } from './useSiteLanguage'

const operations: { operation: ItemOperation; label: string; Icon: LucideIcon }[] = [
  { operation: 'up', label: 'Sposta su', Icon: ArrowUp },
  { operation: 'down', label: 'Sposta giù', Icon: ArrowDown },
  { operation: 'unnest', label: 'Porta al livello superiore', Icon: ArrowLeft },
  { operation: 'nest', label: 'Metti sotto la voce precedente', Icon: ArrowRight },
  { operation: 'delete', label: 'Elimina', Icon: Trash2 },
]

export function MenuEditor() {
  const { view } = useContent()
  if (!view.menus) {
    return <div className="error-message" role="alert"><p>Il file dei menu non è leggibile e va corretto da un tecnico: bro/navigation.json</p></div>
  }
  return <MenuForm saved={view.menus} />
}

/** Every change is saved as a draft at once. */
function MenuForm({ saved }: { saved: Menu[] }) {
  const { view, save, unsaved, isLocked } = useContent()
  const { language, languages } = useSiteLanguage()
  const { container, focus } = useMoveFocus<HTMLElement>()
  const edit = unsaved[menusPath]?.action
  const menus = edit?.type === 'save-menus' ? edit.menus : saved

  // An edit not saved yet keeps the version it started from, even if a newer one has been read since.
  const base = edit ? edit.base : view.menusSource
  const change = (next: Menu[]) => save({ type: 'save-menus', menus: next, base })
  const remove = (menu: Menu, name: string) => window.confirm(`Eliminare il menu “${name}”?`) && change(menus.filter((other) => other !== menu))

  const menusIn = (wanted: string | undefined) => menus.filter((menu) => menuLanguage(menu, languages) === wanted)
  const shown = menusIn(language)
  const isOther = languages !== null && language !== languages.default
  // Without its own menu, a language shows the one of the default language.
  const untranslated = isOther ? menusIn(languages.default).filter(({ name }) => !shown.some((menu) => menu.name === name)) : []
  const active: (string | undefined)[] = languages ? [languages.default, ...languages.others] : [undefined]
  const unused = menus.filter((menu) => !active.includes(menuLanguage(menu, languages)))
  const add = (menu: Menu) => change([...menus, menu])
  /** The buttons that create it disappear. */
  const addTranslated = (menu: Menu) => {
    focus(`article[data-menu=${JSON.stringify(menu.name)}] h4`)
    add(menu)
  }
  const newMenu = (name: string): Menu => ({ name, ...(isOther && { language }), pageTree: [] })
  const translate = (menu: Menu) => {
    const find = (slug: string | null | undefined) => view.pages.find((page) => page.slug === slug)
    return translateMenu(menu, language!, (slug) => find(slug)?.title, (slug) => find(find(slug)?.translations[language!]) ?? null)
  }

  return (
    <section ref={container} inert={isLocked}>
      <div className="page-heading">
        <h3>Menu</h3><SaveStatus path={menusPath} />
      </div>
      <LanguageTabs />
      {shown.map((menu) => (
        <article className="card" key={`${language ?? ''}/${menu.name}`} aria-label={`Menu ${menu.name}`} data-menu={menu.name}>
          <div className="page-heading">
            <h4 tabIndex={-1}>{menuTitle(menu)}</h4>
            <button
              type="button" className="btn-danger"
              onClick={() => remove(menu, menu.name)}
            ><Trash2 />Elimina menu</button>
          </div>
          <MenuItems
            items={menu.pageTree} language={language}
            onChange={(pageTree) => change(menus.map((candidate) => (candidate === menu ? { ...candidate, pageTree } : candidate)))}
          />
        </article>
      ))}
      {untranslated.map((menu) => (
        <article className="card" key={`${language}/${menu.name}`} aria-label={`Menu ${menu.name}`}>
          <h4>{menuTitle(menu)}</h4>
          <p>Questo menu non c’è in {languageText(language!)}: i visitatori vedono quello in {languageText(languages!.default)}.</p>
          <div className="actions">
            <button type="button" className="btn-primary" onClick={() => addTranslated(translate(menu))}><Copy />Crea dal menu in {languageText(languages!.default)}</button>
            <button type="button" className="btn-secondary" onClick={() => addTranslated(newMenu(menu.name))}><Plus />Crea vuoto</button>
          </div>
        </article>
      ))}
      <NewMenuForm
        key={language} names={shown.map(({ name }) => name)} needsMain={![...shown, ...untranslated].some(({ name }) => name === 'main')}
        onCreate={(name) => add(newMenu(name))}
      />
      {unused.length > 0 && (
        <section aria-label="Menu di lingue non attive">
          <h4>Lingua non attiva</h4>
          <p className="secondary">I visitatori non vedono questi menu. Restano nel sito per quando riattiverai la loro lingua.</p>
          <ul className="site-list">
            {unused.map((menu) => {
              const label = `${menuTitle(menu)}, ${languageText(menu.language!)}`
              return (
                <li className="site-item" key={`${menu.language}/${menu.name}`}>
                  <span className="site-name"><strong>{menuTitle(menu)}</strong><span className="secondary">{languageLabel(menu.language!)}</span></span>
                  <button type="button" className="btn-danger" aria-label={`Elimina menu: ${label}`} onClick={() => remove(menu, label)}><Trash2 />Elimina menu</button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </section>
  )
}

function menuTitle({ name }: Menu): string {
  return name === 'main' ? 'Menu principale' : name
}

function MenuItems({ items, language, onChange }: { items: MenuItem[]; language?: string; onChange(items: MenuItem[]): void }) {
  const { container, follow, focus } = useMoveFocus<HTMLDivElement>()
  const [collapsed, setCollapsed] = useState<ItemPath[]>([])
  const [isAddingPages, setIsAddingPages] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  /** Applies a change; `moved` is the item to keep visible and to announce. Returns its new position. */
  const edit = (change: (items: MenuItem[]) => MenuItem[], moved?: ItemPath): ItemPath | null => {
    const { items: next, paths } = trackItems(items, [...collapsed, ...(moved ? [moved] : [])], change)
    const position = moved ? paths.pop()! : null
    const isAncestor = (path: ItemPath) => position !== null && path.length < position.length && path.every((index, level) => position[level] === index)
    setCollapsed(paths.filter((path) => path !== null).filter((path) => !isAncestor(path)))
    if (position) setAnnouncement(positionText(next, position))
    onChange(next)
    return position
  }
  const operate = (path: ItemPath, operation: ItemOperation) => {
    const position = edit((current) => applyOperation(current, path, operation), operation === 'delete' ? undefined : path)
    if (position) return follow(position.join('.'), operation)
    // The focused button is gone: continue from the item now in this place, or from the one before.
    const { item, count } = describePosition(items, path)
    const index = path[path.length - 1]
    const near = index < count - 1 ? path : index > 0 ? path.with(-1, index - 1) : path.slice(0, -1)
    // The number also makes the text of two deletions different: equal texts are not announced again.
    setAnnouncement(`“${itemName(item)}” è stata eliminata. Voci rimaste nello stesso livello: ${count - 1}.`)
    if (near.length > 0) follow(near.join('.'), operation)
    else focus('[data-add], .add-pages input')
  }
  const addAtEnd = (added: MenuItem[]) => {
    onChange([...items, ...added])
    focus(`[data-item="${items.length}"] > .input`)
  }
  const { drag, start } = useItemDrag(container, (from, { path, position }) => edit((current) => moveItem(current, from, path, position), from))

  const renderLevel = (level: MenuItem[], parent: ItemPath) => (
    <ul className="menu-items">
      {level.map((item, index) => {
        const path = [...parent, index]
        const position = path.join('.')
        const isCollapsed = collapsed.some((candidate) => candidate.join('.') === position)
        const drop = drag?.target?.path.join('.') === position ? drag.target.position : null
        const toggle = () => setCollapsed(isCollapsed ? collapsed.filter((candidate) => candidate.join('.') !== position) : [...collapsed, path])
        const addBelowItem = () => {
          if (isCollapsed) toggle()
          onChange(addBelow(items, path, [newMenuItem()]))
          focus(`[data-item="${position}.${item.children.length}"] > .input`)
        }
        return (
          <li key={index} data-drop={drop ?? undefined} data-dragged={drag?.from.join('.') === position || undefined}>
            <MenuItemRow
              item={item} position={position} onChange={(next) => onChange(updateItem(items, path, () => next))}
              isAvailable={(operation) => canApply(items, path, operation)}
              onOperation={(operation) => operate(path, operation)}
              onAddBelow={addBelowItem} onDragStart={(event) => start(event, path)}
              toggle={item.children.length > 0 && (
                <button
                  type="button" className="btn-icon" aria-expanded={!isCollapsed} aria-label={`Voci sotto ${itemName(item)}`}
                  title={isCollapsed ? 'Mostra le voci sotto' : 'Nascondi le voci sotto'} onClick={toggle}
                >{isCollapsed ? <ChevronRight /> : <ChevronDown />}</button>
              )}
            />
            {item.children.length > 0 && (isCollapsed ? <CollapsedItems items={item.children} /> : renderLevel(item.children, path))}
          </li>
        )
      })}
    </ul>
  )
  return (
    <div ref={container} className={drag ? 'is-dragging' : undefined}>
      {items.length === 0 && <p className="secondary">Il menu è vuoto.</p>}
      {renderLevel(items, [])}
      <p className="visually-hidden" role="status">{announcement}</p>
      {isAddingPages
        ? <AddPages items={items} language={language} onCancel={() => { setIsAddingPages(false); focus('[data-add="pages"]') }} onAdd={(added) => { setIsAddingPages(false); addAtEnd(added) }} />
        : (
          <div className="actions">
            <button type="button" className="btn-secondary" data-add="item" onClick={() => addAtEnd([newMenuItem()])}><Plus />Aggiungi voce</button>
            <button type="button" className="btn-secondary" data-add="pages" onClick={() => setIsAddingPages(true)}><ListPlus />Aggiungi pagine</button>
          </div>
        )}
    </div>
  )
}

function itemName(item: MenuItem): string {
  return item.label || 'voce senza nome'
}

function positionText(items: MenuItem[], path: ItemPath): string {
  const { item, parent, position, count } = describePosition(items, path)
  return `“${itemName(item)}” ora è la voce ${position} di ${count} ${parent ? `sotto “${itemName(parent)}”` : 'al primo livello'}.`
}

/** Tells that something needs attention inside a collapsed branch. */
function CollapsedItems({ items }: { items: MenuItem[] }) {
  const { view } = useContent()
  const count = (level: MenuItem[]): number => level.reduce((total, { children }) => total + 1 + count(children), 0)
  const problems = countMenuProblems([{ name: '', pageTree: items }], new Set(view.pages.map(({ slug }) => slug)))
  return (
    <p className="tree-summary secondary">
      {countText(count(items), 'voce', 'voci')}{problems > 0 && <span className="badge badge-problem">{problems} da correggere</span>}
    </p>
  )
}

interface MenuItemRowProps {
  item: MenuItem
  position: string
  /** Button that shows or hides the children. */
  toggle: ReactNode
  onChange(item: MenuItem): void
  isAvailable(operation: ItemOperation): boolean
  onOperation(operation: ItemOperation): void
  onAddBelow(): void
  onDragStart(event: PointerEvent<HTMLElement>): void
}

function MenuItemRow({ item, position, toggle, onChange, isAvailable, onOperation, onAddBelow, onDragStart }: MenuItemRowProps) {
  const { view } = useContent()
  const problems = findItemProblems(item, new Set(view.pages.map(({ slug }) => slug)))
  const name = itemName(item)

  const choose = (destination: Destination) => {
    const { slug: _slug, url: _url, ...others } = item
    const page = view.pages.find(({ slug }) => slug === destination.slug)
    onChange({ ...others, ...destination, label: item.label || page?.title || '' })
  }

  return (
    <div className="menu-item" role="group" aria-label={name} data-item={position}>
      {/* The buttons do the same for the keyboard. */}
      <span className="drag-handle" aria-hidden="true" title="Trascina per spostare" onPointerDown={onDragStart}>⠿</span>
      {toggle}
      <input
        className="input" aria-label="Testo della voce" placeholder="Testo" value={item.label}
        aria-invalid={problems.includes('label')} onChange={(event) => onChange({ ...item, label: event.target.value })}
      />
      <DestinationInput value={item} isInvalid={problems.includes('destination')} onChange={choose} />
      <span className="menu-item-actions">
        <button type="button" className="btn-icon" title="Aggiungi voce sotto" aria-label={`Aggiungi voce sotto: ${name}`} onClick={onAddBelow}><CornerDownRight /></button>
        {operations.map(({ operation, label, Icon }) => (
          <button
            type="button" className="btn-icon" key={operation} data-operation={operation} title={label} aria-label={`${label}: ${name}`}
            disabled={!isAvailable(operation)} onClick={() => onOperation(operation)}
          ><Icon /></button>
        ))}
      </span>
      {problems.length > 0 && (
        <span className="field-problem">
          {problems.includes('label') && 'Indica il testo. '}
          {problems.includes('destination') && 'Scegli una pagina oppure indica un indirizzo valido, come /contatti/ o https://...'}
        </span>
      )}
    </div>
  )
}

function NewMenuForm({ names, needsMain, onCreate }: { names: string[]; needsMain: boolean; onCreate(name: string): void }) {
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const create = (event: FormEvent) => {
    event.preventDefault()
    const id = slugify(name)
    if (!/^[a-z]/.test(id)) return setProblem('Il nome deve iniziare con una lettera.')
    if (names.includes(id)) return setProblem('Esiste già un menu con questo nome.')
    setProblem(null)
    setName('')
    onCreate(id)
  }

  return (
    <>
      {needsMain && (
        <p><button type="button" className="btn-primary" onClick={() => onCreate('main')}><Plus />Crea il menu principale</button></p>
      )}
      <details className="card">
        <summary>Aggiungi un altro menu</summary>
        <form className="form" onSubmit={create}>
          <label>
            Nome del menu
            <input className="input" value={name} onChange={(event) => setName(event.target.value)} />
            <span className="secondary">Un tecnico deve inserirlo nel layout del sito usando questo nome.</span>
          </label>
          {problem && <span className="field-problem" role="alert">{problem}</span>}
          <div className="actions"><button type="submit" className="btn-secondary" disabled={!name.trim()}><Plus />Crea menu</button></div>
        </form>
      </details>
    </>
  )
}
