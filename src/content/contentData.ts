export type JsonObject = Record<string, unknown>

export interface PageIndexEntry extends JsonObject {
  title: string
  slug: string
  createdAt: string
  updatedAt: string
  author: string
}

export interface PageDocument extends JsonObject {
  title: string
  metadata: JsonObject[]
  content: JsonObject
}

export interface PageTreeNode extends JsonObject {
  label: string
  children: PageTreeNode[]
  slug?: string
  url?: string
}

export interface NavigationMenu extends JsonObject {
  name: string
  pageTree: PageTreeNode[]
}

export interface ContentDataset {
  pagesIndex: PageIndexEntry[]
  pageDocuments: Record<string, PageDocument>
  navigation: NavigationMenu[]
}

export interface ContentFiles {
  pagesIndex?: string
  pageDocuments?: Record<string, string>
  navigation?: string
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const AUTHOR_PATTERN = /^(?=.{1,39}$)[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

const invalid = (message: string): never => {
  throw new Error(`Invalid CMS content data: ${message}`)
}

const object = (value: unknown, path: string): JsonObject => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return invalid(`${path} must be an object`)
  }
  return value as JsonObject
}

const nonEmptyString = (value: unknown, path: string): string => {
  if (typeof value !== 'string' || value.length === 0) return invalid(`${path} must be a non-empty string`)
  return value
}

const array = (value: unknown, path: string): unknown[] => {
  if (!Array.isArray(value)) return invalid(`${path} must be an array`)
  return value
}

const parseTimestamp = (value: unknown, path: string): string => {
  const timestamp = nonEmptyString(value, path)
  if (!TIMESTAMP_PATTERN.test(timestamp) || Number.isNaN(Date.parse(timestamp))) {
    return invalid(`${path} must be an RFC 3339 UTC timestamp with milliseconds`)
  }
  return timestamp
}

export function parsePageIndex(value: unknown): PageIndexEntry[] {
  const entries = array(value, 'pages index')
  const slugs = new Set<string>()
  return entries.map((entry, index) => {
    const item = object(entry, `pages index entry ${index}`)
    const title = nonEmptyString(item.title, `pages index entry ${index}.title`)
    const slug = nonEmptyString(item.slug, `pages index entry ${index}.slug`)
    if (!SLUG_PATTERN.test(slug) || slugs.has(slug)) return invalid(`invalid or duplicate slug: ${slug}`)
    slugs.add(slug)
    const createdAt = parseTimestamp(item.createdAt, `pages index entry ${index}.createdAt`)
    const updatedAt = parseTimestamp(item.updatedAt, `pages index entry ${index}.updatedAt`)
    if (Date.parse(updatedAt) < Date.parse(createdAt)) return invalid(`updatedAt precedes createdAt for ${slug}`)
    const author = nonEmptyString(item.author, `pages index entry ${index}.author`)
    if (!AUTHOR_PATTERN.test(author)) return invalid(`invalid GitHub username: ${author}`)
    return { ...item, title, slug, createdAt, updatedAt, author }
  })
}

export function parsePageDocument(value: unknown): PageDocument {
  const item = object(value, 'page document')
  const title = nonEmptyString(item.title, 'page document.title')
  const metadata = array(item.metadata, 'page document.metadata').map((entry, index) =>
    object(entry, `page document.metadata[${index}]`),
  )
  const content = object(item.content, 'page document.content')
  return { ...item, title, metadata, content }
}

function parsePageTreeNode(value: unknown, path: string, knownSlugs: Set<string>): PageTreeNode {
  const item = object(value, path)
  const label = nonEmptyString(item.label, `${path}.label`)
  const children = array(item.children, `${path}.children`).map((child, index) =>
    parsePageTreeNode(child, `${path}.children[${index}]`, knownSlugs),
  )
  const hasSlug = Object.prototype.hasOwnProperty.call(item, 'slug')
  const hasUrl = Object.prototype.hasOwnProperty.call(item, 'url')
  if (hasSlug === hasUrl) return invalid(`${path} must contain exactly one destination`)
  if (hasSlug) {
    const slug = nonEmptyString(item.slug, `${path}.slug`)
    if (!knownSlugs.has(slug)) return invalid(`${path} references unknown page: ${slug}`)
    return { ...item, label, children, slug }
  }
  const url = nonEmptyString(item.url, `${path}.url`)
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error()
  } catch {
    return invalid(`${path}.url must be an absolute HTTP(S) URL`)
  }
  return { ...item, label, children, url }
}

export function parseNavigation(value: unknown, knownSlugs: Iterable<string> = []): NavigationMenu[] {
  const slugs = new Set(knownSlugs)
  return array(value, 'navigation').map((entry, index) => {
    const item = object(entry, `navigation menu ${index}`)
    const name = nonEmptyString(item.name, `navigation menu ${index}.name`)
    const pageTree = array(item.pageTree, `navigation menu ${index}.pageTree`).map((node, nodeIndex) =>
      parsePageTreeNode(node, `navigation menu ${index}.pageTree[${nodeIndex}]`, slugs),
    )
    return { ...item, name, pageTree }
  })
}

export function parseContentDataset(input: {
  pagesIndex: unknown
  pageDocuments: Record<string, unknown>
  navigation: unknown
}): ContentDataset {
  if (!input || typeof input !== 'object' || !input.pagesIndex || !input.navigation || !input.pageDocuments) {
    return invalid('pages index, page documents, and navigation are required')
  }
  const pagesIndex = parsePageIndex(input.pagesIndex)
  const indexedSlugs = new Set(pagesIndex.map((page) => page.slug))
  const documentSlugs = Object.keys(input.pageDocuments)
  if (documentSlugs.some((slug) => !SLUG_PATTERN.test(slug) || !indexedSlugs.has(slug)) || documentSlugs.length !== pagesIndex.length) {
    return invalid('page documents must exactly match indexed slugs')
  }
  const pageDocuments = Object.fromEntries(pagesIndex.map((page) => {
    if (!Object.prototype.hasOwnProperty.call(input.pageDocuments, page.slug)) return invalid(`missing page document: ${page.slug}`)
    const document = parsePageDocument(input.pageDocuments[page.slug])
    if (document.title !== page.title) return invalid(`page title mismatch: ${page.slug}`)
    return [page.slug, document]
  }))
  const navigation = parseNavigation(input.navigation, indexedSlugs)
  return { pagesIndex, pageDocuments, navigation }
}

export function parseContentFiles(files: ContentFiles): ContentDataset {
  if (!files.pagesIndex || !files.navigation || !files.pageDocuments) return invalid('pages.json, page documents, and navigation.json are required')
  const parse = (value: string, path: string): unknown => {
    try { return JSON.parse(value) } catch { return invalid(`${path} is not valid JSON`) }
  }
  return parseContentDataset({
    pagesIndex: parse(files.pagesIndex, '/bro/pages.json'),
    pageDocuments: Object.fromEntries(Object.entries(files.pageDocuments).map(([slug, value]) => [slug, parse(value, `/bro/pages/${slug}.json`)])),
    navigation: parse(files.navigation, '/bro/navigation.json'),
  })
}

export function serializeContentDataset(dataset: ContentDataset): ContentFiles {
  const validated = parseContentDataset(dataset)
  return {
    pagesIndex: JSON.stringify(validated.pagesIndex, null, 2),
    pageDocuments: Object.fromEntries(Object.entries(validated.pageDocuments).map(([slug, document]) => [slug, JSON.stringify(document, null, 2)])),
    navigation: JSON.stringify(validated.navigation, null, 2),
  }
}
