import type { Menu, PageDocument, SiteDefinition } from '../../site/bro/astro/contract'
import type { LanguageSettings } from '../../site/bro/astro/languages'
import type { Redirect } from '../../site/bro/astro/redirects-contract'
import type { Destination, DestinationChange } from '../deployment/destination'
import type { AdapterUpdate } from './adapterVersions'
import type { BroLayout } from './broLayout'
import type { PageProblem } from './pageDocument'

export type ContentAction =
  /** Rereads GitHub and applies the saved drafts. */
  | { type: 'open' }
  /** `language` is checked against the slug; without it, the Page belongs to the default one. */
  | { type: 'create-page'; title: string; slug: string; language?: string }
  /** Copies the content of `source` and links the two Pages. */
  | { type: 'create-translation'; source: string; title: string; slug: string; language: string }
  | { type: 'link-translation'; slug: string; other: string }
  | { type: 'unlink-translation'; slug: string }
  /** `base` is the `source` of the view being edited, so newer content on GitHub is never replaced unnoticed. */
  | { type: 'save-page'; slug: string; document: PageDocument; base: string | null }
  /** Subpages move with their Page. */
  | { type: 'move-page'; slug: string; newSlug: string }
  | { type: 'delete-page'; slug: string }
  | { type: 'save-menus'; menus: Menu[]; base: string | null }
  | { type: 'save-redirects'; redirects: Redirect[]; base: string | null }
  | { type: 'add-image'; fileName: string; bytes: Uint8Array }
  | { type: 'discard'; path: string }
  /** Resolves a conflict in favour of the draft. */
  | { type: 'keep-mine'; path: string }
  /** `replaceAdapter` confirms that adapter files changed by a developer can be replaced. */
  | { type: 'publish'; replaceAdapter?: boolean }
  /** Changes where the Site is published, without publishing the drafts. */
  | { type: 'change-destination'; change: DestinationChange }
  /** Null turns languages off. Commits at once, without the drafts. */
  | { type: 'change-languages'; languages: LanguageSettings | null; replaceAdapter?: boolean }

export interface PageView {
  slug: string
  title: string
  address: string
  /** File content on GitHub; null when the Page is not there yet. */
  source: string | null
  state: 'published' | 'new' | 'modified'
  /** Null when the file cannot be read; `error` explains why. */
  document: PageDocument | null
  error: string | null
  problems: PageProblem[]
  /** Developer file that replaces this page at the same address. */
  overriddenBy: string | null
  /** Undefined when the Site has one language. */
  language?: string
  /** Slug of the translation in each other language; null when it is missing. */
  translations: Record<string, string | null>
}

export interface ContentChange {
  path: string
  subject: 'page' | 'menus' | 'redirects' | 'image'
  /** A moved Page is one change, although it affects two files. */
  kind: 'added' | 'modified' | 'deleted' | 'moved'
  name: string
  /** Published address of a moved Page. */
  previousAddress?: string
  /** Title of the published Page, deleted or replaced, whose address a moved Page has taken. */
  replacedPage?: string
  /** Pages whose changes are discarded with this one, because they use its previous address. */
  discardedWith: string[]
  /** Titles of the Pages that are no longer linked as translations if this change is discarded. */
  unlinkedPages: string[]
  /** Language of a Page, when the Site has several. */
  language?: string
  conflict: boolean
  problems: number
}

/** Everything the content screens show, including unpublished changes. */
export interface ContentView {
  definition: SiteDefinition
  branch: string
  /** Where the Site is published. */
  destination: Destination
  /** First URL segment of every Bro Page, when the site has one. */
  pagesPrefix: string
  /** Null when the Site has one language; `invalid` when a developer has to correct the settings or the User to replace them. */
  languages: LanguageSettings | null | 'invalid'
  /** `outdated` when saving the languages will update the layout of Bro Pages; `custom` when a developer must do it. */
  languageLayout: BroLayout['state']
  /** Bro Pages use a layout of the project: its head and its link to the home are not Bro's. */
  hasSiteLayout: boolean
  /** Adapter files that saving the languages updates. */
  languageAdapterUpdates: AdapterUpdate[]
  /** Slugs of the Pages that are translations of each other in the same language, together. */
  translationConflicts: string[][]
  pages: PageView[]
  /** Null when the menu file cannot be read. */
  menus: Menu[] | null
  /** Menu file on GitHub; null when it does not exist. */
  menusSource: string | null
  /** Counted even without menu changes, because Page changes can break a menu. */
  menuProblems: number
  /** Null when the redirect file cannot be read. */
  redirects: Redirect[] | null
  /** Redirect file on GitHub; null when it does not exist. */
  redirectsSource: string | null
  /** Number of redirects to correct. */
  redirectProblems: number
  /** Files that the next publication adds, so that the site can show redirects. */
  addedSupportFiles: string[]
  /** Adapter files that the next publication updates, so that the site can show subpages and languages. */
  adapterUpdates: AdapterUpdate[]
  /** Site addresses of the files in `public` and of those that developer code generates. */
  siteFiles: string[]
  /** Site addresses of the images that can be selected. */
  images: string[]
  /** Site addresses of pages written by developers. */
  developerPages: string[]
  changes: ContentChange[]
  /** The last action could not delete the FTP credentials that are no longer needed. */
  areSecretsLeft?: boolean
  /** Address assigned to the image added by the last action. */
  addedImage?: string
}

export interface Deployment {
  state: 'none' | 'waiting' | 'running' | 'succeeded' | 'failed'
  runId: number | null
  runUrl: string | null
  /** Null when developers publish the Site in their own way. */
  destination: 'pages' | 'ftp' | null
  /** Known only together with the destination. */
  siteUrl: string | null
}

export interface ImageData { bytes: Uint8Array; type: string }
