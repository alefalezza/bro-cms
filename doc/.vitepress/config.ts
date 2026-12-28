import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vitepress'
import { findBrokenLinks, githubSlug, websiteLink } from './links'

/** Address of Bro on GitHub Pages: change it with a custom domain or another repository name. */
const bro = '/bro-cms/'
const guide = join(import.meta.dirname, '..')
/** Paths of all the files below a directory, with `/` also on Windows. */
const filesIn = (directory: string) => readdirSync(directory, { recursive: true, encoding: 'utf8' }).map((file) => file.replaceAll('\\', '/'))
/** The icon of Bro, included in the pages so that it has only one copy in the repository. */
const icon = `data:image/svg+xml;base64,${readFileSync(join(guide, '../src/assets/favicon.svg')).toString('base64')}`

// Any other file would be published without appearing among the chapters.
const unexpected = filesIn(guide).filter((file) => /^(?!\.vitepress\/).*\.md$/.test(file) && !/^(\d+-[^/]+|README)\.md$/.test(file))
if (unexpected.length > 0) throw new Error(`These files of the guide are not numbered chapters: ${unexpected.join(', ')}`)

/** Every numbered file is a chapter, titled by its first heading. */
const chapters = readdirSync(guide).filter((file) => /^\d+-.+\.md$/.test(file)).sort().map((file, index) => {
  const title = /^# (.+)$/m.exec(readFileSync(join(guide, file), 'utf8'))?.[1]
  if (!title) throw new Error(`${file} has no title`)
  return { text: `${index + 1}. ${title.replace(/[`*]/g, '')}`, link: `/${file.replace(/\.md$/, '')}` }
})

export default defineConfig({
  lang: 'it',
  title: 'Guida a Bro',
  description: 'Come gestire con Bro i contenuti di un sito: pagine, menu, redirect, lingue e pubblicazione.',
  base: `${bro}documentation/`,
  // Inside the build of Bro, which has to run first because it empties `dist`.
  outDir: '../dist/documentation',
  rewrites: { 'README.md': 'index.md' },
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: icon }]],
  // The guide belongs to the application of Bro and shares its offline copy. This runs only during the build.
  transformHead: () => [
    ['link', { rel: 'manifest', href: `${bro}manifest.webmanifest` }],
    ['script', {}, `addEventListener('load', () => navigator.serviceWorker?.register('${bro}sw.js').catch(() => {}))`],
  ],
  markdown: {
    anchor: { slugify: githubSlug },
    codeCopyButtonTitle: 'Copia il codice',
    config(md) {
      // GitHub shows braces as text, while VitePress would read them as Vue code.
      for (const kind of ['text', 'code_inline']) {
        const render = md.renderer.rules[kind]!
        md.renderer.rules[kind] = (...args) => render(...args).replaceAll('{{', '&#123;&#123;')
      }
      md.core.ruler.push('website-links', ({ tokens }) => {
        for (const token of tokens.flatMap(({ children }) => children ?? [])) {
          const href = token.type === 'link_open' && token.attrGet('href')
          if (href) token.attrSet('href', websiteLink(href))
        }
      })
    },
  },
  // VitePress checks only pages, not headings.
  buildEnd({ outDir, site }) {
    const files = filesIn(outDir)
    const pages = files.filter((file) => file.endsWith('.html'))
    const broken = findBrokenLinks(new Map(pages.map((file) => [file, readFileSync(join(outDir, file), 'utf8')])), new Set(files), site.base)
    if (broken.length > 0) throw new Error(`Broken links in the guide:\n${broken.map(({ page, href }) => `- ${page}: ${href}`).join('\n')}`)
  },
  themeConfig: {
    logo: icon,
    // `_self` leaves the guide: without it, VitePress looks for the address among its pages.
    nav: [{ text: 'Apri Bro', link: '../', target: '_self' }],
    sidebar: [{ text: 'Indice', link: '/', items: chapters }],
    // Chapters already end with a link to the next one.
    docFooter: { prev: false, next: false },
    outline: { label: 'In questa pagina' },
    darkModeSwitchLabel: 'Aspetto',
    lightModeSwitchTitle: 'Passa al tema chiaro',
    darkModeSwitchTitle: 'Passa al tema scuro',
    sidebarMenuLabel: 'Capitoli',
    returnToTopLabel: 'Torna all’inizio',
    skipToContentLabel: 'Vai al contenuto',
    notFound: { title: 'Pagina non trovata', quote: 'Questo indirizzo non corrisponde a nessun capitolo.', linkLabel: 'Vai all’indice della guida', linkText: 'Vai all’indice' },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Cerca', buttonAriaLabel: 'Cerca nella guida' },
          modal: {
            displayDetails: 'Mostra i dettagli', resetButtonTitle: 'Cancella la ricerca', backButtonTitle: 'Chiudi la ricerca', noResultsText: 'Nessun risultato per',
            footer: {
              selectText: 'per aprire', selectKeyAriaLabel: 'Invio', navigateText: 'per scorrere', navigateUpKeyAriaLabel: 'Freccia su',
              navigateDownKeyAriaLabel: 'Freccia giù', closeText: 'per chiudere', closeKeyAriaLabel: 'Esc',
            },
          },
        },
      },
    },
  },
})
