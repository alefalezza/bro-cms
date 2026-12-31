import { findFieldProblems } from '../../site/bro/astro/contract'
import { Marked } from '../../site/bro/astro/vendor/marked.js'

const marked = new Marked()

interface TextParts { hasHtml: boolean; links: string[]; images: string[] }

/** Reads a formatted text with the parser of the Sites, so that nothing they would show is missed. */
function readText(markdown: string): TextParts {
  const parts: TextParts = { hasHtml: false, links: [], images: [] }
  marked.walkTokens(marked.lexer(markdown), (token: { type: string; raw: string; href?: string }) => {
    // Line breaks are accepted. The parser joins one at the start of a line with the text that follows.
    if (token.type === 'html' && token.raw.replace(/<br\s*\/?>/gi, '').includes('<')) parts.hasHtml = true
    if (token.type === 'link') parts.links.push(token.href ?? '')
    if (token.type === 'image') parts.images.push(token.href ?? '')
  })
  return parts
}

/** Same rule as the fields for links. An address that hides its scheme with entities is refused as well. */
const isAcceptedLink = (href: string) => findFieldProblems({ link: href }, [{ name: 'link', label: 'link', type: 'link', required: true }]).length === 0

/** The assistant cannot replace these texts: the elements already there could hide different content. */
export const hasHtml = (markdown: string) => readText(markdown).hasHtml

/** Why the assistant cannot write a formatted text, for the model; null when it can. `previous` are the texts it replaces. */
export function findTextProblem(markdown: string, previous: string[], siteImages: readonly string[]): string | null {
  const next = readText(markdown)
  if (next.hasHtml) return 'HTML is not allowed: use Markdown.'
  const old = previous.map(readText)
  const link = next.links.find((href) => !isAcceptedLink(href) && !old.some(({ links }) => links.includes(href)))
  if (link !== undefined) return `"${link}" is not a valid link: use an address of the site such as /contatti/, or a complete one that starts with https://.`
  const image = next.images.find((href) => !siteImages.includes(href) && !old.some(({ images }) => images.includes(href)))
  if (image !== undefined) return `The image "${image}" is not in the site: use only those of read_images.`
  return null
}
