import {
  isValidSlug, parseSiteDefinition, type FieldDefinition, type JsonObject, type Menu, type MenuItem, type PageDocument, type SiteDefinition,
} from '../../site/bro/astro/contract'
import { findItemProblems } from '../content/menuTree'
import { readPageDocument } from '../content/pageDocument'

const pagePattern = /^bro\/pages\/(.+)\.json$/

/**
 * Makes unfinished content renderable. The build refuses incomplete Pages, but a preview
 * must show what has been written so far.
 */
export function completeContent(files: Record<string, string>): Record<string, string> {
  const definition = parseSiteDefinition(JSON.parse(files['bro/sections.json'] ?? 'null'))
  const slugs = new Set<string>()
  const result = Object.fromEntries(Object.entries(files).flatMap(([path, text]) => {
    const slug = pagePattern.exec(path)?.[1]
    if (slug === undefined) return [[path, text]]
    try {
      const page = readPageDocument(text)
      if (!isValidSlug(slug)) return []
      slugs.add(slug)
      return [[path, JSON.stringify(completePage(page, definition))]]
    } catch {
      return [] // One unreadable Page must not prevent the preview of the others.
    }
  }))
  if (result['bro/navigation.json'] !== undefined) result['bro/navigation.json'] = completeMenus(result['bro/navigation.json'], slugs)
  return result
}

function completePage(page: PageDocument, definition: SiteDefinition): PageDocument {
  const layout = definition.layouts.find(({ name }) => name === page.layout)
  return {
    ...page,
    // The build refuses areas that the layout does not declare.
    areas: Object.fromEntries(Object.entries(page.areas).filter(([name]) => !layout || layout.areas.some((area) => area.name === name)).map(([name, sections]) => [name, sections.flatMap((section) => {
      const type = definition.sections.find((candidate) => candidate.type === section.type)
      return type ? [{ ...completeValues(section, type.fields), id: section.id, type: section.type }] : []
    })])),
  }
}

function completeValues(values: JsonObject, fields: FieldDefinition[]): JsonObject {
  const completed = { ...values }
  for (const field of fields) {
    const value = values[field.name]
    if (field.type === 'list') {
      const items = Array.isArray(value) ? value : field.required ? [] : undefined
      if (items) completed[field.name] = items.filter(isObject).map((item) => completeValues(item, field.fields ?? []))
    } else if (field.type === 'boolean') {
      if (field.required) completed[field.name] ??= false
    } else if (field.required && typeof value !== 'string') {
      completed[field.name] = ''
    }
  }
  return completed
}

function completeMenus(text: string, slugs: ReadonlySet<string>): string {
  const complete = (items: MenuItem[]): MenuItem[] => items
    .filter((item) => findItemProblems(item, slugs).length === 0)
    .map((item) => ({ ...item, children: complete(item.children) }))
  try {
    const menus = JSON.parse(text) as Menu[]
    return JSON.stringify(menus.map((menu) => ({ ...menu, pageTree: complete(menu.pageTree) })))
  } catch {
    return '[]'
  }
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
