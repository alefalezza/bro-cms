import { beforeAll, describe, expect, it } from 'vitest'
import { siteFile, siteFilesUnder } from '../activation/siteFiles'
import { page } from '../test/fakeSite'
import { PageRenderer } from './pageRenderer'
import { collectPreviewFiles } from './previewFiles'

const installed = Object.fromEntries(['bro/', 'src/pages/', 'src/components/'].flatMap(siteFilesUnder).map((path) => [path, siteFile(path)]))
const renderer = new PageRenderer()

/** Renders a page of an activated site, with the files that each scenario adds or replaces. */
async function render(changes: Record<string, string>, slug = 'index') {
  const site: Record<string, string> = {
    ...installed, 'src/layouts/BroPage.astro': siteFile('src/layouts/plain.astro'),
    'bro/config.json': '{"version":"1.0.0","websiteName":"Caffè","framework":"astro"}', 'bro/pages/index.json': page('Home'), ...changes,
  }
  const content = new Map(Object.entries(site).filter(([path]) => /^bro\/(pages\/|navigation|sections)/.test(path)))
  const files = await collectPreviewFiles(Object.keys(site), content, async (paths) => new Map(paths.map((path) => [path, site[path]])))
  return renderer.render({ ...files, slug })
}

// Loading the compiler takes most of the time of the first scenario.
beforeAll(() => render({}), 20_000)

describe('page renderer', () => {
  it('renders a subpage', async () => {
    const { address, html } = await render({
      'bro/pages/servizi/consulenza.json': page('Consulenza'),
    }, 'servizi/consulenza')

    expect(address).toBe('/servizi/consulenza/')
    expect(html).toContain('<title>Consulenza | Caffè</title>')
  })

  describe('in a site with languages', () => {
    const translated = (title: string) => JSON.stringify({ ...JSON.parse(page(title)), translationGroup: 'g' })
    const menu = (label: string, language?: string) => ({ name: 'main', language, pageTree: [{ label, url: '/x/', children: [] }] })
    const site = {
      'src/layouts/BroPage.astro': siteFile('new/layout.astro'),
      'bro/config.json': '{"version":"1.0.0","websiteName":"Caffè","framework":"astro","languages":{"default":"it","others":["en","de"]}}',
      'bro/pages/chi-siamo.json': translated('Chi siamo'), 'bro/pages/en/about.json': translated('About us'),
      'bro/pages/en.json': page('Home'), 'bro/pages/de/kontakt.json': page('Kontakt'),
      'bro/navigation.json': JSON.stringify([menu('Contatti'), menu('Contacts', 'en')]),
    }

    it('declares the language and shows its menu, its home, and the translations', async () => {
      const { html } = await render(site, 'en/about')

      expect(html).toContain('<html lang="en">')
      expect(html).toContain('<a class="site-name" href="/en/"')
      expect(html).toContain('>Contacts</a>')
      expect(html).not.toContain('>Contatti</a>')
      expect(html).toMatch(/<a href="\/chi-siamo\/" lang="it" hreflang="it"[^>]*>italiano<\/a>/)
      expect(html).toMatch(/<a href="\/en\/about\/" lang="en" hreflang="en" aria-current="page"[^>]*>English<\/a>/)
      expect(html.match(/<link rel="alternate"[^>]*>/g)?.map((link) => link.replace(/https?:\/\/[^/]+/, ''))).toEqual([
        '<link rel="alternate" hreflang="it" href="/chi-siamo/">', '<link rel="alternate" hreflang="x-default" href="/chi-siamo/">',
        '<link rel="alternate" hreflang="en" href="/en/about/">',
      ])
    })

    it('uses the menu and the home of the default language when a language has none', async () => {
      const { html } = await render(site, 'de/kontakt')

      expect(html).toContain('<html lang="de">')
      expect(html).toContain('<a class="site-name" href="/"')
      expect(html).toContain('>Contatti</a>')
      expect(html).not.toContain('hreflang')
    })

    it('shows the menu of the language also in a layout installed earlier and below a prefix', async () => {
      const { html } = await render({
        ...site, 'src/layouts/BroPage.astro': "---\nimport BroMenu from '../../bro/astro/BroMenu.astro'\n---\n<BroMenu name=\"main\" />",
        'bro/config.json': site['bro/config.json'].replace('{', '{"pagesPrefix":"info",'),
      }, 'en/about')

      expect(html).toContain('>Contacts</a>')
    })

    it('declares the language of the content inside the layout of the project', async () => {
      const files = {
        ...site, 'src/layouts/Base.astro': '<html><head></head><body><slot /></body></html>',
        'src/layouts/BroPage.astro': siteFile('src/layouts/wrapped.astro').replace('__SITE_LAYOUT__', './Base.astro'),
      }

      expect((await render(files, 'en/about')).html).toMatch(/<body><div lang="en"[^>]*>.*italiano/s)
      expect((await render({ ...files, 'bro/config.json': '{"websiteName":"Caffè"}' }, 'en/about')).html).not.toContain('lang=')
    })

    it('leaves out only the links between two translations in one language', async () => {
      const files = { ...site, 'bro/pages/en/copy.json': translated('Copy'), 'bro/pages/de/uber.json': translated('Über uns') }

      expect((await render(files, 'en/copy')).html).not.toContain('hreflang')
      expect((await render(files, 'chi-siamo')).html).toMatch(/hreflang="de"[^>]*>Deutsch/)
    })

    it('leaves out only the menus that the build would refuse', async () => {
      const { html } = await render({ ...site, 'bro/navigation.json': JSON.stringify([menu('Contatti'), menu('Ripetuto', 'it'), menu('Sbagliato', 'Inglese')]) }, 'chi-siamo')

      expect(html).toContain('>Contatti</a>')
    })

    it('renders as in one language when the settings are invalid', async () => {
      const { html } = await render({ ...site, 'bro/config.json': '{"websiteName":"Caffè","languages":{"default":"it","others":["it"]}}' }, 'en/about')

      expect(html).toContain('<html lang="it">')
    })

    it('renders as before when languages are off', async () => {
      const { html } = await render({ ...site, 'bro/config.json': '{"websiteName":"Caffè"}' }, 'en/about')

      expect(html).toContain('<html lang="it">')
      expect(html).toContain('<title>About us | Caffè</title>')
      expect(html).toContain('<a class="site-name" href="/"')
      expect(html).toContain('>Contatti</a>')
      expect(html).not.toContain('hreflang')
    })
  })

  it('renders every installed section with its scoped styles', async () => {
    const { html, notices } = await render({ 'bro/pages/index.json': page('Home', [
      { id: 'a', type: 'hero', title: 'Caffè & tè', image: '/images/a.png' }, { id: 'b', type: 'text', body: '**ciao**' },
      { id: 'c', type: 'text-image', body: 'x', image: '/images/b.png', imagePosition: 'left' },
      { id: 'd', type: 'cards', items: [{ title: 'Uno', link: '/uno/' }] }, { id: 'e', type: 'call-to-action', title: 'Vieni', buttonLabel: 'Ora', link: '/x/' },
    ]) })

    expect(html).toContain('<title>Home | Caffè</title>')
    expect(html).toMatch(/<h1[^>]*>Caffè &amp; tè<\/h1>/)
    expect(html).toContain('<strong>ciao</strong>')
    expect(html).toMatch(/class="bro-text-image image-left"/)
    expect(html).toMatch(/<a href="\/uno\/"[^>]*>Uno<\/a>/)
    expect(html).toMatch(/<style>[^<]*\.bro-call-to-action\[data-astro-cid/)
    expect(notices).toEqual([])
  })

  it('shows the formats in every long text of the installed sections', async () => {
    const text = '**forte** e [link](/x/)'
    const { html } = await render({ 'bro/pages/index.json': page('Home', [
      { id: 'a', type: 'hero', title: 'A', text }, { id: 'b', type: 'text', body: text }, { id: 'c', type: 'text-image', body: text, image: '/images/b.png' },
      { id: 'd', type: 'cards', items: [{ title: 'Uno', text }] }, { id: 'e', type: 'call-to-action', title: 'Vieni', text, buttonLabel: 'Ora', link: '/x/' },
    ]) })

    expect(html.match(/<p><strong>forte<\/strong> e <a href="\/x\/">link<\/a><\/p>/g)).toHaveLength(5)
  })

  it('gives components the logger and the cache of a static build', async () => {
    const { html } = await render({ 'src/components/bro/text.astro': "---\nAstro.logger.info('a'); Astro.cache.set({ maxAge: 60 })\n---\n<i>Resta</i>", 'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]) })

    expect(html).toContain('>Resta</i>')
  })

  it('removes the line breaks between elements, as Astro does when it builds', async () => {
    const { html } = await render({ 'src/components/bro/text.astro': '<p><b>a</b>\n<b>b</b> <b>c</b></p>', 'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]) })

    expect(html).toContain('>a</b><b>b</b> <b>c</b>')
  })

  it('shows unfinished content that the build would refuse', async () => {
    const { html } = await render({
      'bro/pages/index.json': page('Home', [{ id: 'a', type: 'hero' }, { id: 'b', type: 'cards', items: [null, {}] }, { id: 'c', type: 'removed' }, { id: 'd', type: 'text', body: 'Fine' }]),
      'bro/pages/broken.json': '{', 'bro/navigation.json': '[{"name":"main","pageTree":[{"label":"","url":"","children":[]}]}]',
    })

    expect(html).toContain('Fine')
    expect(html).toMatch(/<h1[^>]*><\/h1>/)
    expect(html.match(/<h3/g)).toHaveLength(1)
  })

  it('uses the layout, aliases, styles, and menus of an existing site', async () => {
    const { html } = await render({
      'src/layouts/BroPage.astro': siteFile('src/layouts/wrapped.astro').replace('__SITE_LAYOUT__', './Base.astro'),
      'src/layouts/Base.astro': `---
import BroMenu from '@/../bro/astro/BroMenu.astro'
import { year } from '~lib'
import '../styles/global.css'
interface Props { title: string }
const { title } = Astro.props
const canonical = new URL(Astro.url.pathname, Astro.site)
---
<html><head><title>{title} - DEV</title><link rel="canonical" href={canonical} /></head>
<body><nav><BroMenu /></nav><slot /><footer>{Astro.slots.has('footer') ? 'extra' : year}</footer></body></html>`,
      'src/lib/index.ts': 'export const year: number = 2026',
      'src/styles/global.css': '@import "./colors.css"; body { background: url(../assets/bg.png) }', 'src/styles/colors.css': 'body { color: red }',
      'src/assets/bg.png': '', 'tsconfig.json': '{ // aliases\n "compilerOptions": { "paths": { "@/*": ["./src/*"], "~lib": ["src/lib/index.ts"] }, } }',
      'bro/navigation.json': JSON.stringify([{ name: 'main', pageTree: [{ label: 'Inizio', slug: 'index', children: [{ label: 'Sotto', url: '/sotto/', children: [] }] }] }]),
    })

    expect(html).toContain('<title>Home - DEV</title>')
    expect(html).toMatch(/<a href="\/">Inizio<\/a>\s*<ul>\s*<li>\s*<a href="\/sotto\/">/)
    expect(html).toContain('<footer>2026</footer>')
    expect(html).toContain('body { color: red }')
    expect(html).toContain('url("/@bro-preview/src/assets/bg.png")')
  })

  it('renders the rest of the page and names what is not available', async () => {
    const { html, notices } = await render({
      'src/components/bro/text.astro': `---
import Counter from './Counter.jsx'
import { formatDate } from 'date-library'
import { getCollection } from 'astro:content'
const posts = await getCollection('blog')
---
<p>{posts.length} {formatDate(1)} {Astro.props.body}</p><Counter client:load />
<style lang="scss">p { a { color: red } }</style>
<script>import x from 'x'; x()</script>`,
      'src/components/bro/Counter.jsx': '', 'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'Resta' }]),
    })

    expect(html).toContain('Resta')
    expect(notices.map(({ kind }) => kind).sort()).toEqual(['content', 'module', 'module', 'script', 'style'])
  })

  it.each<[string, string, Record<string, string>, RegExp]>([
    ['a component that runs only in the browser', `import Chart from './Chart.jsx'\n---\n<Chart client:only="react" /><i>Resta</i>`, { 'src/components/bro/Chart.jsx': '' }, /Chart.*<i>Resta/s],
    ['values of a missing package', `import day from 'dayjs'\nimport * as all from 'x'\nconst list = all.items.map((x) => x.id)\n---\n<i title={day().format('L')}>{day(1).format()}{[...list].length}Resta</i>`, {}, /<i title(="")?>0Resta<\/i>/],
    ['a package exported again', `import { Icon } from './icons'\n---\n<Icon /><i>Resta</i>`, { 'src/components/bro/icons.ts': "export * from 'icons'" }, /<i>Resta/],
    ['a missing collection entry', `import { getEntry } from 'astro:content'\nconst entry = await getEntry('a', 'b')\n---\n<i>{entry.data.title}Resta</i>`, {}, /<i>Resta/],
    ['the image of a missing collection entry', `import { getEntry } from 'astro:content'\nimport { Image } from 'astro:assets'\nconst entry = await getEntry('a', 'b')\n---\n<Image src={entry.data.cover} alt="" /><i>Resta</i>`, {}, /<img src(="")?[^>]*><i>Resta/],
    ['a local component exported again twice', `import { Button } from './ui'\n---\n<Button /><i>Resta</i>`,
      { 'src/components/bro/ui.ts': "export * from './buttons'", 'src/components/bro/buttons.ts': "export * from './Button'", 'src/components/bro/Button.tsx': '' }, /Button.*<i>Resta/s],
    ['a module that calls a function with await', `import { a } from './wait'\n---\n<i>{a}Resta</i>`, { 'src/components/bro/wait.ts': 'export const a = await (async () => 1)()' }, /<i>Resta/],
    ['a module that creates its own require', `import { a } from './own'\n---\n<i>{a}Resta</i>`,
      { 'src/components/bro/own.ts': "import { createRequire } from 'node:module'\nconst require = createRequire(import.meta.url)\nexport const a = require('x')" }, /<i>Resta/],
    ['a module that waits while it loads', `import { a } from './wait'\n---\n<i>{a}Resta</i>`, { 'src/components/bro/wait.ts': 'export const a = await Promise.resolve(1)' }, /<i>Resta/],
  ])('keeps rendering around %s', async (_scenario, component, files, expected) => {
    const { html, notices } = await render({ ...files, 'src/components/bro/text.astro': `---\n${component}`, 'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]) })

    expect(html).toMatch(expected)
    expect(notices).not.toEqual([])
  })

  it('resolves modules like the build', async () => {
    const { html, notices } = await render({
      'src/components/bro/text.astro': `---
import styles from './a.module.css'
import { phone } from '../../data/site.json'
import { tool } from 'lib/tool'
import { Image } from 'astro:assets'
const relative = Object.keys(import.meta.glob('../../data/*.json'))
const raw = Object.values(import.meta.glob('@/icons/*.svg', { eager: true, query: '?raw', import: 'default' }))
const photos = import.meta.glob('../../assets/*.png')
---
<p class={styles.title}>{phone} {tool} {relative.join()}</p><Fragment set:html={raw[0]} />
<Image src={photos['../../assets/a.png']()} alt="" id="foto" style={{ width: '1px' }} />
<style>img { width: 100% }</style>`,
      'src/components/bro/a.module.css': '.title { color: red }', 'src/data/site.json': '{"phone":"123"}', 'src/lib/tool.ts': "const module = 'ok'; export const tool = module",
      'src/icons/i.svg': '<svg id="i" />', 'src/assets/a.png': '', 'tsconfig.json': '{ "extends": "./tsconfig.base.json" }',
      'tsconfig.base.json': '{ "compilerOptions": { "baseUrl": "src", "paths": { "@/*": ["./*"] } } }', 'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]),
    })

    expect(html).toMatch(/<p class="title"[^>]*>123 ok \.\.\/\.\.\/data\/site\.json<\/p>/)
    expect(html).toContain('<svg id="i" />')
    expect(html).toMatch(/<img src="\/@bro-preview\/src\/assets\/a\.png"[^>]*id="foto"[^>]*style="width:1px"[^>]*data-astro-cid/)
    expect(notices).toEqual([])
  })

  it('selects the same files as the build in globs', async () => {
    const { html } = await render({
      'src/components/bro/text.astro': `---
import { siblings } from '../../list'
import note from '../../note.txt?raw'
const options = Object.keys(import.meta.glob('../../data/{*.json,b/*.ts}'))
const nested = Object.keys(import.meta.glob('/src/data/**'))
const chosen = Object.values(import.meta.glob<{ use: (x: any) => any }>(['../../lib/*.ts', '!**/*.test.ts'], { eager: true, import: 'name' }))
---
<p>{options.join()} {nested.join()} {chosen.join()} {note} {siblings.join()}</p>`,
      'src/data/a.json': '{}', 'src/data/b/c.ts': '', 'src/lib/a.ts': "export const name = 'scelto'", 'src/lib/a.test.ts': "throw new Error('excluded')", 'src/note.txt': 'nota',
      'src/list/index.ts': "export const siblings = Object.keys(import.meta.glob('./*.ts'))", 'src/list/one.ts': '',
      'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]),
    })

    expect(html).toContain('../../data/a.json,../../data/b/c.ts /src/data/a.json,/src/data/b/c.ts scelto nota ./one.ts</p>')
  })

  it('resolves aliases from the base address of an extended configuration', async () => {
    const { html, notices } = await render({
      'src/components/bro/text.astro': `---\nimport { ok } from '@/a'\n---\n<p>{ok}</p>`, 'src/a.ts': "export const ok = 'trovato'",
      'tsconfig.json': '{ "extends": "./config/base.json", "compilerOptions": { "paths": { "@/*": ["./*"] } } }', 'config/base.json': '{ "compilerOptions": { "baseUrl": "../src" } }',
      'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]),
    })

    expect(html).toContain('trovato')
    expect(notices).toEqual([])
  })

  it('includes imported styles with their conditions and keeps external imports first', async () => {
    const { html } = await render({
      'src/layouts/BroPage.astro': `---\nimport '../styles/a.css'\n---\n<html><head></head><body></body></html>\n<style is:global>@import "../styles/d.css";</style>`,
      'src/styles/a.css': '@import url(b.css);\n@import "./c.css" layer(base) print;\n@import "https://fonts.example/x.css";\ni { background: url("@/i.png") }',
      'src/styles/b.css': 'b { color: red }', 'src/styles/c.css': 'nav { display: none }', 'src/styles/d.css': 'u { color: blue }', 'src/i.png': '',
      'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["src/*"] } } }',
    })

    expect(html).toContain('<style>@import "https://fonts.example/x.css";')
    expect(html).toContain('b { color: red }')
    expect(html).toMatch(/@media print \{\s*@layer base \{\s*nav \{ display: none \}/)
    expect(html).toContain('url("/@bro-preview/src/i.png")')
    expect(html).toContain('u { color: blue }')
  })

  it('supports images processed by Astro and small scripts', async () => {
    const { html } = await render({
      'src/components/bro/text.astro': `---
import { Image } from 'astro:assets'
import photo from '../../assets/photo.png'
import Logo from '../../assets/logo.svg'
---
<Image src={photo} alt="Foto" /><Logo width="20" /><script>const name: string = 'ok'; console.log(name)</script>`,
      'src/assets/photo.png': '', 'src/assets/logo.svg': '<svg viewBox="0 0 1 1"><path /></svg>',
      'bro/pages/index.json': page('Home', [{ id: 'a', type: 'text', body: 'x' }]),
    })

    expect(html).toContain('<img src="/@bro-preview/src/assets/photo.png" loading="lazy" alt="Foto"')
    expect(html).toContain('<svg width="20" viewBox="0 0 1 1">')
    expect(html).toMatch(/<script type="module">\s*const name\s*= 'ok'; console\.log\(name\)/)
  })

  it('marks styles that need the Tailwind compiler', async () => {
    const { html, usesTailwind, notices } = await render({
      'src/layouts/BroPage.astro': `---\nimport '../t.css'\n---\n<html><head></head><body class="p-4"></body></html>`, 'src/t.css': '@import "tailwindcss"; @plugin "@tailwindcss/typography"; @source "../lib/*.js"; @theme { --color-x: red } /* fine */',
    })

    expect(usesTailwind).toBe(true)
    expect(html).toMatch(/<style type="text\/tailwindcss">@import "tailwindcss";\s*@source "\.\.\/lib\/\*\.js"; @theme \{ --color-x: red \}/)
    expect(notices).toEqual([{ kind: 'style', name: '@plugin @tailwindcss/typography' }])
  })

  it.each([
    ['a syntax error', { 'src/components/bro/text.astro': '---\nconst = 1\n---' }, /text\.astro/],
    ['a missing Page', { 'bro/pages/index.json': '{' }, /Page not found/],
  ])('explains %s', async (_scenario, changes, message) => {
    await expect(render(changes)).rejects.toThrow(message)
  })
})
