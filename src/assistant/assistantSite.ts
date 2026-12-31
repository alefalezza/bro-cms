import type { PageDocument } from '../../site/bro/astro/contract'
import { pagePath, type ContentSession, type SaveAction, type UnsavedEdit } from '../components/content/contentContext'
import type { ContentView } from '../content/contentView'

/** What the assistant can use of the open Site. It has neither the token nor the CMS client. */
export interface AssistantSite {
  /** Latest state: read again at each use. */
  read(): Pick<ContentView, 'definition' | 'pages' | 'menus' | 'languages' | 'pagesPrefix' | 'images' | 'developerPages'>
  /** Document as the editor shows it, unsaved edits included; null when it is missing or cannot be read. */
  readDocument(slug: string): PageDocument | null
  /** Path inside the area of the Site, for example `pages/servizi`. */
  openScreen(): string
  /** Bro is publishing or applying another action. */
  isLocked(): boolean
  /** False when the browser has not saved the draft: the screen shows it and offers a retry. */
  saveDocument(slug: string, document: PageDocument): Promise<boolean>
  createPage(page: { title: string; slug: string; language?: string }): Promise<void>
}

/** Newer than what React has drawn: the model can call several functions before the next render. */
export interface LatestContent {
  view: ContentView | null
  unsaved: Record<string, UnsavedEdit>
  locks: number
  screen: string
}

interface Connection {
  latest(): LatestContent
  save(action: SaveAction): Promise<boolean>
  run: ContentSession['run']
}

export function createAssistantSite({ latest, save, run }: Connection): AssistantSite {
  // The assistant is shown only after the content has been read.
  const read = () => latest().view!
  const findPage = (slug: string) => read().pages.find((page) => page.slug === slug)
  const findEdit = (slug: string) => {
    const action = latest().unsaved[pagePath(slug)]?.action
    return action?.type === 'save-page' ? action : undefined
  }
  return {
    read,
    readDocument: (slug) => findEdit(slug)?.document ?? findPage(slug)?.document ?? null,
    openScreen: () => latest().screen,
    isLocked: () => latest().locks > 0,
    saveDocument: (slug, document) => {
      // Like the editor: an edit not saved yet keeps the version of GitHub it started from.
      const edit = findEdit(slug)
      return save({ type: 'save-page', slug, document, base: edit ? edit.base : findPage(slug)?.source ?? null })
    },
    createPage: async (page) => { await run({ type: 'create-page', ...page }) },
  }
}
