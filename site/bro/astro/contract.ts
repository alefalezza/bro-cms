/**
 * Bro content contract. The CMS and the Astro adapter use this same file,
 * so both apply the same rules to pages, sections, and menus.
 */
import { isLanguageCode, type LanguageSettings } from './languages'

export type JsonObject = Record<string, unknown>

export type FieldType = 'text' | 'longtext' | 'markdown' | 'image' | 'link' | 'boolean' | 'select' | 'list'

export interface FieldDefinition extends JsonObject {
  name: string
  label: string
  type: FieldType
  required?: boolean
  /** Allowed values of a `select` field. */
  options?: string[]
  /** Fields of each item of a `list` field. */
  fields?: FieldDefinition[]
}

export interface SectionDefinition extends JsonObject { type: string; label: string; fields: FieldDefinition[] }
export interface AreaDefinition extends JsonObject { name: string; label: string }
export interface LayoutDefinition extends JsonObject { name: string; label: string; areas: AreaDefinition[] }
export interface SiteDefinition extends JsonObject { layouts: LayoutDefinition[]; sections: SectionDefinition[] }

export interface Section extends JsonObject { id: string; type: string }
export interface PageDocument extends JsonObject {
  title: string
  layout: string
  areas: Record<string, Section[]>
  /** Shared by the translations of a page. Checked by `languages.ts`, only in a site with languages. */
  translationGroup?: string
}

export interface MenuItem extends JsonObject {
  label: string
  children: MenuItem[]
  /** Exactly one of `slug` (a Bro Page) and `url` (any other destination) is present. */
  slug?: string
  url?: string
}
export interface Menu extends JsonObject {
  name: string
  /** Missing in the menus of the default language, and in those of a site with one language. */
  language?: string
  pageTree: MenuItem[]
}

const FIELD_TYPES: readonly FieldType[] = ['text', 'longtext', 'markdown', 'image', 'link', 'boolean', 'select', 'list']
const NAME = /^[a-z][a-zA-Z0-9-]*$/
const SEGMENT = '[a-z0-9]+(?:-[a-z0-9]+)*'
const SLUG = new RegExp(`^${SEGMENT}(?:/${SEGMENT})*$`)
const RESERVED_FIELDS = ['id', 'type']

function fail(path: string, problem: string): never {
  throw new Error(`Invalid Bro content: ${path} ${problem}`)
}

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function object(value: unknown, path: string): JsonObject {
  if (!isObject(value)) return fail(path, 'must be an object')
  return value
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(path, 'must be an array')
  return value
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) fail(path, 'must be a non-empty string')
  return value
}

function uniqueName(value: unknown, path: string, used: Set<string>, pattern = NAME): string {
  const name = text(value, path)
  if (!pattern.test(name)) fail(path, `has an invalid format: ${name}`)
  if (used.has(name)) fail(path, `is duplicated: ${name}`)
  used.add(name)
  return name
}

/** Segments separated by `/`. `index` is the home page: it is valid only alone. */
export function isValidSlug(slug: string): boolean {
  return SLUG.test(slug) && (slug === 'index' || !slug.split('/').includes('index'))
}

export function parseSiteDefinition(value: unknown, path = 'bro/sections.json'): SiteDefinition {
  const root = object(value, path)
  const layoutNames = new Set<string>()
  const sectionTypes = new Set<string>()
  const layouts = array(root.layouts, `${path}: layouts`).map((entry, index) => {
    const at = `${path}: layouts[${index}]`
    const layout = object(entry, at)
    const areaNames = new Set<string>()
    const areas = array(layout.areas, `${at}.areas`).map((item, areaIndex) => {
      const area = object(item, `${at}.areas[${areaIndex}]`)
      return {
        ...area,
        name: uniqueName(area.name, `${at}.areas[${areaIndex}].name`, areaNames),
        label: text(area.label, `${at}.areas[${areaIndex}].label`),
      }
    })
    if (areas.length === 0) fail(`${at}.areas`, 'must not be empty')
    return { ...layout, name: uniqueName(layout.name, `${at}.name`, layoutNames), label: text(layout.label, `${at}.label`), areas }
  })
  if (layouts.length === 0) fail(`${path}: layouts`, 'must not be empty')
  const sections = array(root.sections, `${path}: sections`).map((entry, index) => {
    const at = `${path}: sections[${index}]`
    const section = object(entry, at)
    return {
      ...section,
      type: uniqueName(section.type, `${at}.type`, sectionTypes),
      label: text(section.label, `${at}.label`),
      fields: parseFields(section.fields, `${at}.fields`, false),
    }
  })
  return { ...root, layouts, sections }
}

function parseFields(value: unknown, path: string, insideList: boolean): FieldDefinition[] {
  const names = new Set<string>(insideList ? [] : RESERVED_FIELDS)
  return array(value, path).map((entry, index) => {
    const at = `${path}[${index}]`
    const field = object(entry, at)
    const type = field.type as FieldType
    if (!FIELD_TYPES.includes(type)) fail(`${at}.type`, `is not supported: ${String(field.type)}`)
    if (type === 'list' && insideList) fail(`${at}.type`, 'cannot be a list inside another list')
    if (field.required !== undefined && typeof field.required !== 'boolean') fail(`${at}.required`, 'must be true or false')
    const parsed: FieldDefinition = {
      ...field, type, name: uniqueName(field.name, `${at}.name`, names), label: text(field.label, `${at}.label`),
    } as FieldDefinition
    if (type === 'select') {
      parsed.options = array(field.options, `${at}.options`).map((option, optionIndex) => text(option, `${at}.options[${optionIndex}]`))
    }
    if (type === 'list') parsed.fields = parseFields(field.fields, `${at}.fields`, true)
    return parsed
  })
}

export function parsePage(value: unknown, definition: SiteDefinition, path: string): PageDocument {
  const page = object(value, path)
  const title = text(page.title, `${path}: title`)
  const layoutName = text(page.layout, `${path}: layout`)
  const layout = definition.layouts.find(({ name }) => name === layoutName)
  if (!layout) return fail(`${path}: layout`, `is not declared: ${layoutName}`)
  const ids = new Set<string>()
  const areas = Object.fromEntries(Object.entries(object(page.areas, `${path}: areas`)).map(([name, content]) => {
    const at = `${path}: areas.${name}`
    if (!layout.areas.some((area) => area.name === name)) fail(at, `is not declared by layout ${layoutName}`)
    return [name, array(content, at).map((entry, index) => parseSection(entry, definition, ids, `${at}[${index}]`))]
  }))
  return { ...page, title, layout: layoutName, areas }
}

function parseSection(value: unknown, definition: SiteDefinition, ids: Set<string>, path: string): Section {
  const section = object(value, path)
  const id = text(section.id, `${path}.id`)
  if (ids.has(id)) fail(`${path}.id`, `is duplicated: ${id}`)
  ids.add(id)
  const type = text(section.type, `${path}.type`)
  const declared = definition.sections.find((candidate) => candidate.type === type)
  if (!declared) return fail(`${path}.type`, `is not declared: ${type}`)
  validateFields(section, declared.fields, path)
  return { ...section, id, type }
}

function validateFields(values: JsonObject, fields: FieldDefinition[], path: string): void {
  const [problem] = findFieldProblems(values, fields)
  if (problem) fail(`${path}.${problem.path}`, problemDescriptions[problem.code])
}

export type FieldProblemCode = 'required' | 'invalid-value' | 'invalid-option' | 'invalid-link' | 'invalid-image'
export interface FieldProblem {
  /** Location inside the section, for example `title` or `items[0].link`. */
  path: string
  code: FieldProblemCode
}

const problemDescriptions: Record<FieldProblemCode, string> = {
  required: 'is required',
  'invalid-value': 'has the wrong type',
  'invalid-option': 'is not an allowed value',
  'invalid-link': 'is not a valid link',
  'invalid-image': 'is not a valid image address',
}

export function findFieldProblems(values: JsonObject, fields: FieldDefinition[], prefix = ''): FieldProblem[] {
  return fields.flatMap((field) => {
    const path = `${prefix}${field.name}`
    const value = values[field.name]
    const isEmpty = value === undefined || value === null || (typeof value === 'string' && !value.trim())
      || (Array.isArray(value) && value.length === 0)
    if (isEmpty) return field.required ? [{ path, code: 'required' as const }] : []
    if (field.type === 'list') {
      if (!Array.isArray(value)) return [{ path, code: 'invalid-value' as const }]
      return value.flatMap((item, index) => isObject(item)
        ? findFieldProblems(item, field.fields ?? [], `${path}[${index}].`)
        : [{ path: `${path}[${index}]`, code: 'invalid-value' as const }])
    }
    const code = valueProblem(value, field)
    return code ? [{ path, code }] : []
  })
}

function valueProblem(value: unknown, field: FieldDefinition): FieldProblemCode | null {
  if (field.type === 'boolean') return typeof value === 'boolean' ? null : 'invalid-value'
  if (typeof value !== 'string') return 'invalid-value'
  if (field.type === 'select' && !field.options?.includes(value)) return 'invalid-option'
  if (field.type === 'link' && !isLink(value)) return 'invalid-link'
  if (field.type === 'image' && !isMenuAddress(value)) return 'invalid-image'
  return null
}

export function parseNavigation(
  value: unknown, pageSlugs: Iterable<string>, path = 'bro/navigation.json', languages: LanguageSettings | null = null,
): Menu[] {
  const slugs = new Set(pageSlugs)
  const names = new Map<string | undefined, Set<string>>()
  return array(value, path).map((entry, index) => {
    const at = `${path}: [${index}]`
    const menu = object(entry, at)
    if (menu.language !== undefined) {
      const language = text(menu.language, `${at}.language`)
      if (languages && !isLanguageCode(language)) fail(`${at}.language`, `is not a language code: ${language}`)
    }
    const language = menuLanguage(menu as Menu, languages)
    const used = names.get(language) ?? new Set()
    names.set(language, used)
    return { ...menu, name: uniqueName(menu.name, `${at}.name`, used), pageTree: parseMenuItems(menu.pageTree, slugs, `${at}.pageTree`) }
  })
}

/** Without languages, only the menus that have none belong to the site. */
export function menuLanguage(menu: Menu, languages: LanguageSettings | null): string | undefined {
  return menu.language ?? languages?.default
}

function parseMenuItems(value: unknown, slugs: Set<string>, path: string): MenuItem[] {
  return array(value, path).map((entry, index) => {
    const at = `${path}[${index}]`
    const item = object(entry, at)
    if ((item.slug === undefined) === (item.url === undefined)) fail(at, 'must have either slug or url')
    if (item.slug !== undefined && !slugs.has(text(item.slug, `${at}.slug`))) fail(`${at}.slug`, `names a missing page: ${String(item.slug)}`)
    if (item.url !== undefined) {
      const url = text(item.url, `${at}.url`)
      if (!isMenuAddress(url)) fail(`${at}.url`, `is not a valid address: ${url}`)
    }
    return { ...item, label: text(item.label, `${at}.label`), children: parseMenuItems(item.children, slugs, `${at}.children`) }
  })
}

/** An address inside the site, such as `/contatti/`, or a complete web address. */
export function isMenuAddress(value: string): boolean {
  return isSitePath(value) || isWebUrl(value)
}

function isSitePath(value: string): boolean {
  return /^\/(?![/\\])\S*$/.test(value)
}

function isWebUrl(value: string): boolean {
  return /^https?:\/\/[^\s/]\S*$/i.test(value)
}

function isLink(value: string): boolean {
  return isMenuAddress(value) || /^(#|mailto:|tel:)\S+$/i.test(value)
}
