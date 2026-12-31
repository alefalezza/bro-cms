import { createContext, useContext } from 'react'
import type { ContentAction, ContentView } from '../../content/contentView'
import type { CmsClient } from '../../worker/cmsClient'

export type SaveAction = Extract<ContentAction, { type: 'save-page' | 'save-menus' | 'save-redirects' }>

export interface ContentSession {
  api: CmsClient
  owner: string
  name: string
  /** Base URL of the site area, without a trailing slash. */
  baseUrl: string
  view: ContentView
  /** Applies an action and rejects when it fails. Editors are locked until it ends. */
  run(action: Exclude<ContentAction, SaveAction>): Promise<ContentView>
  isLocked: boolean
  /** Saves while the User types. The content stays in `unsaved` until the Worker confirms it. Never rejects: tells whether it was saved. */
  save(action: SaveAction): Promise<boolean>
  /** Edits not confirmed yet, by file path. Editors show these instead of the view. */
  unsaved: Record<string, UnsavedEdit>
  /** Slugs whose subpages are hidden in the Page list. */
  collapsedPages: ReadonlySet<string>
  togglePage(slug: string): void
  /** Time of the last publication in this visit, while GitHub may not have started its workflow. */
  publishedAt: number | null
  /** The panel of the assistant takes the place of the preview in windows without room for both. */
  isAssistantOpen: boolean
  closeAssistant(): void
}

export interface UnsavedEdit {
  action: SaveAction
  pending: number
  /** Reason of the last failure; null while saving. */
  error: unknown
}

export const menusPath = 'bro/navigation.json'
export { redirectsPath } from '../../content/redirects'
export const pagePath = (slug: string) => `bro/pages/${slug}.json`

export const ContentContext = createContext<ContentSession | null>(null)

export function useContent(): ContentSession {
  const session = useContext(ContentContext)
  if (!session) throw new Error('useContent requires ContentArea')
  return session
}
