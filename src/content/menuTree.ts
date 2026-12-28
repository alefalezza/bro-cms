import { isMenuAddress, menuLanguage, type Menu, type MenuItem } from '../../site/bro/astro/contract'
import type { LanguageSettings } from '../../site/bro/astro/languages'
import type { PageNode } from './pageTree'

/** Position of an item: the index at each level, from the root. */
export type ItemPath = number[]
export type ItemOperation = 'up' | 'down' | 'nest' | 'unnest' | 'delete'
export type MenuItemProblem = 'label' | 'destination'

export function newMenuItem(): MenuItem {
  return { label: '', url: '', children: [] }
}

export function updateItem(items: MenuItem[], [index, ...rest]: ItemPath, update: (item: MenuItem) => MenuItem): MenuItem[] {
  return items.map((item, position) => {
    if (position !== index) return item
    return rest.length === 0 ? update(item) : { ...item, children: updateItem(item.children, rest, update) }
  })
}

export function canApply(items: MenuItem[], path: ItemPath, operation: ItemOperation): boolean {
  const index = path[path.length - 1]
  switch (operation) {
    case 'up':
    case 'nest': return index > 0
    case 'down': return index < siblings(items, path).length - 1
    case 'unnest': return path.length > 1
    case 'delete': return true
  }
}

export function applyOperation(items: MenuItem[], path: ItemPath, operation: ItemOperation): MenuItem[] {
  if (!canApply(items, path, operation)) return items
  // Unnesting involves the parent and its own siblings, so it is applied one level higher.
  if (operation === 'unnest') {
    const parentPath = path.slice(0, -1)
    return editLevel(items, parentPath, (level, parentIndex) => {
      const parent = level[parentIndex]
      const index = path[path.length - 1]
      return [
        ...level.slice(0, parentIndex),
        { ...parent, children: parent.children.filter((_child, position) => position !== index) },
        parent.children[index],
        ...level.slice(parentIndex + 1),
      ]
    })
  }
  return editLevel(items, path, (level, index) => {
    const others = level.filter((_item, position) => position !== index)
    if (operation === 'delete') return others
    if (operation === 'nest') {
      return updateItem(others, [index - 1], (previous) => ({ ...previous, children: [...previous.children, level[index]] }))
    }
    return others.toSpliced(operation === 'up' ? index - 1 : index + 1, 0, level[index])
  })
}

/** Runs an edit on the list that contains the item at `path`. */
function editLevel(items: MenuItem[], path: ItemPath, edit: (level: MenuItem[], index: number) => MenuItem[]): MenuItem[] {
  if (path.length === 1) return edit(items, path[0])
  return updateItem(items, path.slice(0, -1), (parent) => ({ ...parent, children: edit(parent.children, path[path.length - 1]) }))
}

function siblings(items: MenuItem[], path: ItemPath): MenuItem[] {
  return path.slice(0, -1).reduce((level, index) => level[index].children, items)
}

/**
 * Updates the items of Pages that have a new slug. The items of a deleted Page, which has null,
 * are removed and their children move up one level.
 */
export function followPagesInMenus(menus: Menu[], newSlugs: ReadonlyMap<string, string | null>): Menu[] {
  const follow = (items: MenuItem[]): MenuItem[] => items.flatMap((item) => {
    const children = follow(item.children)
    const newSlug = item.slug === undefined ? undefined : newSlugs.get(item.slug)
    if (newSlug === null) return children
    return [{ ...item, ...(newSlug !== undefined && { slug: newSlug }), children }]
  })
  return menus.map((menu) => ({ ...menu, pageTree: follow(menu.pageTree) }))
}

/** Menus of different languages can have the same name. */
export function isSameMenu(first: Menu, second: Menu, languages: LanguageSettings | null): boolean {
  return first.name === second.name && menuLanguage(first, languages) === menuLanguage(second, languages)
}

/** Names that two menus of the same language would have. */
export function findMenuConflicts(menus: Menu[], languages: LanguageSettings | null): string[] {
  return [...new Set(menus.filter((menu, index) => menus.slice(0, index).some((other) => isSameMenu(other, menu, languages))).map(({ name }) => name))]
}

/**
 * Copies a menu for another language. Items lead to the translations, where they exist, and take their titles
 * unless the User had chosen a different text. `translate` returns the translation of a Page, or null.
 */
export function translateMenu(
  menu: Menu, language: string, titleOf: (slug: string) => string | undefined, translate: (slug: string) => { slug: string; title: string } | null,
): Menu {
  const copy = (items: MenuItem[]): MenuItem[] => items.map((item) => {
    const translation = item.slug === undefined ? null : translate(item.slug)
    return {
      ...item, children: copy(item.children),
      ...(translation && { slug: translation.slug, label: item.label === titleOf(item.slug!) ? translation.title : item.label }),
    }
  })
  return { ...menu, language, pageTree: copy(menu.pageTree) }
}

/**
 * Adds back the published items of the given Pages that are missing, below the same parent. An item takes back
 * its published children that moved up when it was removed. Every other item stays as it is.
 */
export function restoreMenuItems(menus: Menu[], published: Menu[], slugs: ReadonlySet<string>, languages: LanguageSettings | null = null): Menu[] {
  return menus.map((menu) => {
    const source = published.find((other) => isSameMenu(other, menu, languages))
    if (!source) return menu
    // Published items of these Pages that are still in the menu are not added again.
    const key = ({ slug, label }: MenuItem) => JSON.stringify([slug, label])
    const present = new Map<string, number>()
    const count = (items: MenuItem[]) => items.forEach((item) => {
      present.set(key(item), (present.get(key(item)) ?? 0) + 1)
      count(item.children)
    })
    count(menu.pageTree)

    // `before` are the published siblings of missing parents, which precede `wanted` at this level.
    const restore: Restore = (level, wanted, before = []) => wanted.reduce((result, item, index) => {
      const earlier = [...before, ...wanted.slice(0, index)]
      if (item.slug !== undefined && slugs.has(item.slug)) {
        const remaining = present.get(key(item)) ?? 0
        if (remaining === 0) return insertItem(result, item, earlier, restore)
        present.set(key(item), remaining - 1)
      }
      const at = findSameItem(result, item)
      // Without its parent, what is below it returns to this level.
      if (at === -1) return restore(result, item.children, earlier)
      return result.with(at, { ...result[at], children: restore(result[at].children, item.children) })
    }, level)

    return { ...menu, pageTree: restore(menu.pageTree, source.pageTree) }
  })
}

type Restore = (level: MenuItem[], wanted: MenuItem[], before?: MenuItem[]) => MenuItem[]

/** Inserts a published item after the nearest sibling that preceded it, or where its first child now is. */
function insertItem(level: MenuItem[], item: MenuItem, earlier: MenuItem[], restore: Restore): MenuItem[] {
  const others = [...level]
  const adopted: MenuItem[] = []
  const start = earlier.reduce((after, sibling) => Math.max(after, findSameItem(others, sibling) + 1), 0)
  let position: number | null = null
  for (const child of item.children) {
    // The children moved up into the place of the item: look there first, as the same Page can be elsewhere too.
    const from: number = position ?? start
    const after = findSameItem(others.slice(from), child)
    const at = after === -1 ? findSameItem(others, child) : from + after
    if (at === -1) continue
    position ??= at
    adopted.push(...others.splice(at, 1))
  }
  position ??= start
  return others.toSpliced(position, 0, { ...item, children: restore(adopted, item.children) })
}

/** Index of the item with the same destination, preferring the one with the same text; -1 when there is none. */
function findSameItem(level: MenuItem[], { label, slug, url }: MenuItem): number {
  const isSame = (other: MenuItem) => other.slug === slug && other.url === url
  const exact = level.findIndex((other) => isSame(other) && other.label === label)
  return exact === -1 ? level.findIndex(isSame) : exact
}

export function findItemProblems(item: MenuItem, slugs: ReadonlySet<string>): MenuItemProblem[] {
  const hasDestination = item.slug === undefined ? isMenuAddress(item.url ?? '') : slugs.has(item.slug)
  return [...(item.label.trim() ? [] : ['label' as const]), ...(hasDestination ? [] : ['destination' as const])]
}

export function countMenuProblems(menus: Menu[], slugs: ReadonlySet<string>): number {
  const count = (items: MenuItem[]): number =>
    items.reduce((total, item) => total + findItemProblems(item, slugs).length + count(item.children), 0)
  return menus.reduce((total, menu) => total + count(menu.pageTree), 0)
}

export type DropPosition = 'before' | 'inside' | 'after'

/** Moves an item with its children. Returns the same items when the target is the item itself or one of its descendants. */
export function moveItem(items: MenuItem[], from: ItemPath, target: ItemPath, position: DropPosition): MenuItem[] {
  if (from.every((index, level) => target[level] === index)) return items
  const item = siblings(items, from)[from[from.length - 1]]
  const without = editLevel(items, from, (level, index) => level.toSpliced(index, 1))
  // The removal shifts the target when an item before it, or before one of its ancestors, leaves the same list.
  const last = from.length - 1
  const isShifted = target.length > last && from.slice(0, last).every((index, level) => target[level] === index) && target[last] > from[last]
  const shifted = isShifted ? target.with(last, target[last] - 1) : target
  if (position === 'inside') return addBelow(without, shifted, [item])
  return editLevel(without, shifted, (level, index) => level.toSpliced(position === 'before' ? index : index + 1, 0, item))
}

export function addBelow(items: MenuItem[], path: ItemPath, added: MenuItem[]): MenuItem[] {
  return updateItem(items, path, (parent) => ({ ...parent, children: [...parent.children, ...added] }))
}

/** Menu items for the chosen Pages; a Page goes below its nearest chosen ancestor. */
export function menuItemsForPages(tree: PageNode[], chosen: ReadonlySet<string>): MenuItem[] {
  return tree.flatMap(({ slug, page, children }) => {
    const below = menuItemsForPages(children, chosen)
    return page && chosen.has(slug) ? [{ label: page.title || slug, slug, children: below }] : below
  })
}

/** Applies a change and tells where the items at `paths` are afterwards; null for a deleted one. */
export function trackItems(items: MenuItem[], paths: ItemPath[], change: (items: MenuItem[]) => MenuItem[]): { items: MenuItem[]; paths: (ItemPath | null)[] } {
  const mark = Symbol('tracked')
  type Marked = MenuItem & { [mark]?: number[] }
  const marked = paths.reduce((tree, path, index) => updateItem(tree, path, (item: Marked) => ({ ...item, [mark]: [...item[mark] ?? [], index] })), items)
  const found: (ItemPath | null)[] = paths.map(() => null)
  const collect = (level: Marked[], parent: ItemPath): MenuItem[] => level.map(({ [mark]: indexes = [], ...item }, position) => {
    const path = [...parent, position]
    indexes.forEach((index) => { found[index] = path })
    return { ...(item as MenuItem), children: collect(item.children, path) }
  })
  return { items: collect(change(marked), []), paths: found }
}

/** Position of an item among its siblings, starting from 1, and the item that contains it. */
export function describePosition(items: MenuItem[], path: ItemPath): { item: MenuItem; parent: MenuItem | null; position: number; count: number } {
  const level = siblings(items, path)
  const index = path[path.length - 1]
  const parent = path.length > 1 ? siblings(items, path.slice(0, -1))[path[path.length - 2]] : null
  return { item: level[index], parent, position: index + 1, count: level.length }
}
