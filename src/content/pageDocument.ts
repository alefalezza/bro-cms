import {
  findFieldProblems, isValidSlug, type FieldDefinition, type FieldProblemCode, type JsonObject, type PageDocument, type Section, type SiteDefinition,
} from '../../site/bro/astro/contract'

export interface PageProblem {
  /** Null when the problem concerns the whole page. */
  sectionId: string | null
  path: string
  code: FieldProblemCode | 'unknown-section' | 'unknown-area' | 'unknown-layout' | 'invalid-address'
}

export function newPage(title: string, definition: SiteDefinition): PageDocument {
  const [layout] = definition.layouts
  return { title, layout: layout.name, areas: Object.fromEntries(layout.areas.map(({ name }) => [name, []])) }
}

/** Initial values of a new section or list item: an unchecked box is already an answer. */
export function initialValues(fields: FieldDefinition[]): JsonObject {
  return Object.fromEntries(fields.filter(({ type, required }) => type === 'boolean' && required).map(({ name }) => [name, false]))
}

/** Reads a page that may be incomplete, as long as its structure can be shown in the editor. */
export function readPageDocument(text: string): PageDocument {
  const page = JSON.parse(text) as Partial<PageDocument> | null
  const areas = page?.areas
  if (typeof page?.title !== 'string' || typeof page.layout !== 'string' || !isRecord(areas)) {
    throw new Error('title, layout, and areas are required')
  }
  const sections = Object.values(areas).flatMap((content) => {
    if (!Array.isArray(content)) throw new Error('every area must be a list of sections')
    return content as Partial<Section>[]
  })
  if (sections.some((section) => !isRecord(section) || typeof section.id !== 'string' || typeof section.type !== 'string')) {
    throw new Error('every section must have an id and a type')
  }
  if (new Set(sections.map(({ id }) => id)).size !== sections.length) throw new Error('section ids must be unique')
  return page as PageDocument
}

export function findPageProblems(page: PageDocument, definition: SiteDefinition): PageProblem[] {
  const layout = definition.layouts.find(({ name }) => name === page.layout)
  return [
    ...(page.title.trim() ? [] : [{ sectionId: null, path: 'title', code: 'required' as const }]),
    ...(layout ? [] : [{ sectionId: null, path: 'layout', code: 'unknown-layout' as const }]),
    ...Object.entries(page.areas).flatMap(([area, sections]) => [
      ...(layout && !layout.areas.some(({ name }) => name === area)
        ? [{ sectionId: null, path: area, code: 'unknown-area' as const }] : []),
      ...sections.flatMap((section): PageProblem[] => {
        const type = definition.sections.find((candidate) => candidate.type === section.type)
        if (!type) return [{ sectionId: section.id, path: 'type', code: 'unknown-section' }]
        return findFieldProblems(section, type.fields).map((problem) => ({ ...problem, sectionId: section.id }))
      }),
    ]),
  ]
}

/** Applies a layout without losing sections: those in areas it does not have move to its first area. */
export function changeLayout(page: PageDocument, layoutName: string, definition: SiteDefinition): PageDocument {
  const layout = definition.layouts.find(({ name }) => name === layoutName)
  if (!layout) return page
  const names = layout.areas.map(({ name }) => name)
  const displaced = Object.entries(page.areas).filter(([name]) => !names.includes(name)).flatMap(([, sections]) => sections)
  return {
    ...page, layout: layoutName,
    areas: Object.fromEntries(names.map((name, index) => [
      name, [...(page.areas[name] ?? []), ...(index === 0 ? displaced : [])],
    ])),
  }
}

export function slugify(title: string): string {
  return title.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function pageAddress(slug: string, pagesPrefix: string): string {
  const path = [pagesPrefix, slug === 'index' ? '' : slug].filter(Boolean).join('/')
  return path ? `/${path}/` : '/'
}

export { isValidSlug }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
