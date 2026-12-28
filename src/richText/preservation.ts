import { Marked } from '../../site/bro/astro/vendor/marked.js'

/** The converter of the Sites, so that the comparison is about what visitors see. */
const marked = new Marked()

/** Whether the visual editor can keep the text as the Site shows it today. */
export function isPreserved(markdown: string, convert: (markdown: string) => string): boolean {
  if (hasHtml(markdown)) return false
  try {
    return parse(markdown).isEqualNode(parse(convert(markdown)))
  } catch {
    // The editor has no place for something in the text.
    return false
  }
}

/** Elements and comments, which the editor would show as symbols. A line break is only a line break. */
function hasHtml(markdown: string): boolean {
  let isFound = false
  marked.walkTokens(marked.lexer(markdown), (token: { type: string; raw: string }) => {
    if (token.type === 'html' && !/^<br\s*\/?>$/i.test(token.raw.trim())) isFound = true
  })
  return isFound
}

const blocks = 'address, blockquote, body, br, dd, div, dl, dt, h1, h2, h3, h4, h5, h6, hr, li, ol, p, pre, table, tbody, td, tfoot, th, thead, tr, ul'

/** The page made of the text, without the spaces that browsers do not show. */
function parse(markdown: string): HTMLElement {
  const { body } = new DOMParser().parseFromString(marked.parse(markdown, { async: false }) as string, 'text/html')
  const isBlock = (node: Node | null) => node instanceof Element && node.matches(blocks)
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  for (const text of texts) {
    if (text.parentElement!.closest('pre')) continue
    let value = text.data.replace(/[ \t\n]+/g, ' ')
    const isInBlock = isBlock(text.parentNode)
    if (isBlock(text.previousSibling) || (isInBlock && !text.previousSibling)) value = value.replace(/^ /, '')
    if (isBlock(text.nextSibling) || (isInBlock && !text.nextSibling)) value = value.replace(/ $/, '')
    if (value) text.data = value
    else text.remove()
  }
  return body
}
