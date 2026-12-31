import type { PageView } from '../content/contentView'
import type { AssistantSite } from './assistantSite'

const MAX_PAGES = { full: 300, compact: 50 }

/** For the consent: it also names what the functions can read. */
export const dataDescription = 'l’elenco delle pagine del sito, le lingue e la schermata aperta; quando servono alla risposta, anche testi, tipi di sezione, menu e nomi delle immagini, anche se non ancora pubblicati'

/** Slug of the Page in the editor, if one is open. */
export function findOpenPage(screen: string, pages: PageView[]): string | undefined {
  const slug = /^pages\/(.+?)\/?$/.exec(screen)?.[1]
  return pages.some((page) => page.slug === slug) ? slug : undefined
}

/** Sent with each question. The texts are not here: the model reads them only when it needs them. */
export function describeSite(site: AssistantSite, size: 'full' | 'compact') {
  const { pages, languages } = site.read()
  const openPage = findOpenPage(site.openScreen(), pages)
  // When not all fit, the Pages the User is working on come first.
  const rank = ({ slug, state }: (typeof pages)[number]) => (slug === openPage ? 0 : state === 'published' ? 2 : 1)
  const isCut = pages.length > MAX_PAGES[size]
  const shown = isCut ? pages.toSorted((a, b) => rank(a) - rank(b)).slice(0, MAX_PAGES[size]) : pages
  return {
    openScreen: site.openScreen(), ...(openPage !== undefined && { openPage }),
    ...(languages && languages !== 'invalid' && { languages }),
    pages: shown.map(({ slug, title, address, language, state, problems }) => ({
      slug, title: site.readDocument(slug)?.title ?? title, address, ...(language && { language }), state, ...(problems.length > 0 && { problems: problems.length }),
    })),
    ...(isCut && { pagesNotShown: pages.length - shown.length }),
  }
}
