/** Renders Markdown fields without adding a dependency to the site. Managed by Bro. */
import { siteUrl } from './content'
import { Marked } from './vendor/marked.js'

const marked = new Marked({
  walkTokens(token: { type: string; href?: string }) {
    if ((token.type === 'link' || token.type === 'image') && token.href) token.href = siteUrl(token.href)
  },
})

export function renderMarkdown(source = ''): string {
  return marked.parse(source, { async: false }) as string
}
