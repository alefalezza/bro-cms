import { describe, expect, it } from 'vitest'
import type { Menu } from '../../site/bro/astro/contract'
import { siteFile } from '../activation/siteFiles'
import { createFakeSite, page } from '../test/fakeSite'
import releasedLayout from '../test/releasedLayouts/new-1.astro?raw'
import { adapterVersions } from './adapterVersions'
import type { ContentAction, ContentView } from './contentView'

const configFile = 'bro/config.json'
const layoutFile = 'src/layouts/BroPage.astro'
const file = (slug: string) => `bro/pages/${slug}.json`
const config = (languages?: unknown) => JSON.stringify({ version: '1.0.0', websiteName: 'Site', framework: 'astro', extra: { a: 1 }, languages })
const linked = (title: string, group: string) => JSON.stringify({ ...JSON.parse(page(title)), translationGroup: group })
const menu = (name: string, language?: string, ...slugs: string[]): Menu =>
  ({ name, ...(language && { language }), pageTree: slugs.map((slug) => ({ label: slug, slug, children: [] })) })

const adapterFiles = Object.keys(adapterVersions) as (keyof typeof adapterVersions)[]
const adapter = (version: (versions: string[]) => string | undefined) =>
  Object.fromEntries(adapterFiles.flatMap((path) => { const id = version(adapterVersions[path]); return id ? [[path, id]] : [] }))
const currentAdapter = adapter((versions) => versions.at(-1))
/** Files of a site activated before languages existed. */
const earlierAdapter = adapter((versions) => versions.at(-2))

const italianAndEnglish = { default: 'it', others: ['en'] }
const three = { default: 'it', others: ['en', 'de'] }

function setup(files: Record<string, string>, ...settings: [unknown?]) {
  // An explicit `undefined` is a site with one language.
  const languages = settings.length > 0 ? settings[0] : three
  const site = createFakeSite({ [configFile]: config(languages), ...('bro/astro/content.ts' in files ? {} : currentAdapter), [layoutFile]: siteFile('new/layout.astro'), ...files })
  const workspace = site.open()
  const run = (action: ContentAction) => workspace.execute('owner', 'site', action)
  return { ...site, run, change: (settings: typeof three | null, replaceAdapter?: boolean) => run({ type: 'change-languages', languages: settings, replaceAdapter }) }
}
const remove = (slug: string): ContentAction => ({ type: 'delete-page', slug })
const discard = (slug: string): ContentAction => ({ type: 'discard', path: file(slug) })
const translate = (source: string, slug: string, title = 'About us'): ContentAction => ({ type: 'create-translation', source, slug, title, language: slug.slice(0, 2) })
const link = (slug: string, other: string): ContentAction => ({ type: 'link-translation', slug, other })
const unlink = (slug: string): ContentAction => ({ type: 'unlink-translation', slug })
const find = (view: ContentView, slug: string) => view.pages.find((candidate) => candidate.slug === slug)!
const changed = (view: ContentView) => view.changes.map(({ path }) => path)

describe('language settings', () => {
  it('are saved alone, with the files that an earlier site needs, preserving other properties', async () => {
    const { run, change, commits, files } = setup({ ...earlierAdapter, [layoutFile]: releasedLayout, [file('a')]: page('A') }, undefined)
    const before = await run({ type: 'create-page', title: 'Bozza', slug: 'bozza' })
    expect(before).toMatchObject({ languages: null, languageLayout: 'outdated' })
    expect(before.languageAdapterUpdates.map(({ path }) => path).sort()).toEqual([...adapterFiles].sort())
    const view = await change(three)

    expect(view).toMatchObject({ languages: three, languageLayout: 'ready', languageAdapterUpdates: [], adapterUpdates: [] })
    expect(changed(view)).toEqual([file('bozza')])
    expect(commits).toHaveLength(1)
    expect(commits[0].files.map(({ path }) => path).sort()).toEqual([configFile, ...adapterFiles, layoutFile].sort())
    expect(JSON.parse(files[configFile])).toEqual(JSON.parse(config(three)))
    expect(files[layoutFile]).toBe(siteFile('new/layout.astro'))
    expect(find(view, 'a')).toMatchObject({ address: '/a/', language: 'it' })
  })

  it('give a language to the Pages already below its address', async () => {
    const { change } = setup({ [file('en')]: page('Home'), [file('en/a')]: page('A'), [file('english')]: page('B') }, undefined)
    const { pages } = await change(italianAndEnglish)

    expect(pages.map(({ slug, language, address }) => [slug, language, address])).toEqual([['en', 'en', '/en/'], ['en/a', 'en', '/en/a/'], ['english', 'it', '/english/']])
  })

  it.each<[string, Record<string, string>, typeof three | null]>([
    ['adding a language', {}, { default: 'it', others: ['en', 'de', 'fr'] }],
    ['removing a language that has only menus', { 'bro/navigation.json': JSON.stringify([menu('main'), menu('main', 'de')]) }, italianAndEnglish],
    ['correcting the default language', { [file('a')]: page('A') }, { default: 'fr', others: ['en', 'de'] }],
    ['turning languages off', { [file('a')]: linked('A', 'x'), [file('en/a')]: linked('A', 'x') }, null],
  ])('are saved when %s, without changing content', async (_scenario, content, settings) => {
    const { change, commits, files } = setup(content)
    expect((await change(settings)).languages).toEqual(settings)

    expect(commits[0].files.map(({ path }) => path)).toEqual([configFile])
    expect(files).toMatchObject(content)
  })

  it('bring back translations and menus when the same languages are turned on again', async () => {
    const { change } = setup({ [file('a')]: linked('A', 'x'), [file('en/a')]: linked('A', 'x'), 'bro/navigation.json': JSON.stringify([menu('main'), menu('main', 'en')]) })
    expect(find(await change(null), 'a')).toMatchObject({ language: undefined, translations: {} })

    const view = await change(three)
    expect(find(view, 'a').translations).toEqual({ en: 'en/a', de: null })
    expect(view.menus).toHaveLength(2)
  })

  const translations = { [file('a')]: linked('A', 'x'), [file('b')]: linked('B', 'x') }
  it.each<[string, string, string, Record<string, string>, unknown, typeof three]>([
    ['an invalid code', 'languages-invalid', '', {}, undefined, { default: 'it', others: ['English'] }],
    ['a repeated language', 'languages-invalid', '', {}, undefined, { default: 'it', others: ['en', 'en'] }],
    ['no other language', 'languages-invalid', '', {}, undefined, { default: 'it', others: [] }],
    ['the removal of a language with Pages', 'language-in-use', 'en: 2', { [file('en')]: page('Home'), [file('en/a')]: page('A') }, three, { default: 'it', others: ['de'] }],
    ['a language with Pages as the default one', 'language-in-use', 'en: 1', { [file('en/a')]: page('A') }, three, { default: 'en', others: ['de'] }],
    ['two translations in one language', 'translation-conflict', 'a, b', translations, undefined, three],
    ['two menus with the same name', 'menu-conflict', 'main', { 'bro/navigation.json': JSON.stringify([menu('main'), menu('main', 'en')]) }, { default: 'it', others: ['de'] }, { default: 'en', others: ['de'] }],
    ['a menu with an invalid language', 'content-invalid', 'bro/navigation.json', { 'bro/navigation.json': JSON.stringify([menu('main', 'Inglese')]) }, undefined, three],
    ['a group that is not a text', 'content-invalid', file('a'), { [file('a')]: page('A').replace('{', '{"translationGroup":5,') }, undefined, three],
    ['a file that the earlier adapter ignores', 'content-invalid', '_old/Bozza', { ...earlierAdapter, [file('_old/Bozza')]: page('Bozza') }, undefined, three],
  ])('are refused with %s', async (_scenario, code, detail, content, languages, settings) => {
    const { change, commits } = setup(content, languages)

    await expect(change(settings)).rejects.toMatchObject({ code, message: expect.stringContaining(detail) })
    expect(commits).toEqual([])
  })

  it('cannot remove a language whose Pages are deleted only in the drafts, or exist only there', async () => {
    const { run, change } = setup({ [file('en/a')]: page('A') })
    await run(remove('en/a'))
    await run({ type: 'create-page', title: 'B', slug: 'de/b', language: 'de' })

    await expect(change({ default: 'it', others: ['de'] })).rejects.toMatchObject({ code: 'language-in-use', message: 'en: 1' })
    await expect(change(italianAndEnglish)).rejects.toMatchObject({ code: 'language-in-use', message: 'de: 1' })
    await run({ type: 'discard', path: file('de/b') })
    await run({ type: 'publish' })
    expect((await change({ default: 'it', others: ['de'] })).languages).toEqual({ default: 'it', others: ['de'] })
  })

  it('wait for the publication of a conflict corrected in the drafts', async () => {
    const { run, change } = setup(translations, undefined)
    await run(unlink('b'))
    await expect(change(three)).rejects.toMatchObject({ code: 'translation-conflict' })
    await run({ type: 'publish' })

    expect((await change(three)).languages).toEqual(three)
  })

  it('are refused with a conflict that exists only in the drafts', async () => {
    const { run, change } = setup({ [file('a')]: linked('A', 'x'), [file('en/a')]: linked('A', 'x') })
    await change(null)
    await run({ type: 'move-page', slug: 'en/a', newSlug: 'about' })

    await expect(change(three)).rejects.toMatchObject({ code: 'translation-conflict', message: 'a, about' })
  })

  it('replace an adapter file changed by a developer only after confirmation, and never the layout', async () => {
    const { change, files, commits } = setup({ ...earlierAdapter, 'bro/astro/BroMenu.astro': 'custom', [layoutFile]: '<html></html>' }, undefined)
    await expect(change(three)).rejects.toMatchObject({ code: 'adapter-changed' })
    expect(commits).toEqual([])

    expect((await change(three, true)).languageLayout).toBe('custom')
    expect(files['bro/astro/BroMenu.astro']).toBe(siteFile('bro/astro/BroMenu.astro'))
    expect(files[layoutFile]).toBe('<html></html>')
  })

  it('never install a layout that needs files missing from the adapter of a developer', async () => {
    const { change, files } = setup({ 'bro/astro/content.ts': 'custom', [layoutFile]: releasedLayout }, italianAndEnglish)

    expect((await change(three)).languageLayout).toBe('custom')
    expect(JSON.parse(files[configFile]).languages).toEqual(three)
    expect(files[layoutFile]).toBe(releasedLayout)
  })

  it('count a moved Page once when its language cannot be removed', async () => {
    const { run, change } = setup({ [file('en/a')]: page('A') })
    await run({ type: 'move-page', slug: 'en/a', newSlug: 'en/b' })

    await expect(change({ default: 'it', others: ['de'] })).rejects.toMatchObject({ message: 'en: 1' })
  })

  it('are unchanged when GitHub refuses the commit', async () => {
    const { run, change, state } = setup({}, undefined)
    state.rejection = new Error('refused')
    await expect(change(three)).rejects.toThrow('refused')

    expect((await run({ type: 'open' })).languages).toBeNull()
  })

  it('left invalid by a developer keep content editable, stop publishing, and can be replaced', async () => {
    const { run, change } = setup({ [file('a')]: page('A') }, { default: 'it', others: ['it'] })
    const view = await run({ type: 'create-page', title: 'B', slug: 'en/b' })
    expect(view.languages).toBe('invalid')
    expect(find(view, 'en/b').language).toBeUndefined()
    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-invalid', message: expect.stringContaining(configFile) })

    await change(three)
    expect((await run({ type: 'publish' })).changes).toEqual([])
  })

  it('written by a developer update the adapter with the next publication', async () => {
    const { run, commits } = setup({ ...earlierAdapter })
    await run({ type: 'create-page', title: 'B', slug: 'b' })
    await run({ type: 'publish' })

    expect(commits[0].files.map(({ path }) => path).sort()).toEqual([...adapterFiles, file('b')].sort())
  })
})

describe('translations', () => {
  const site = { [file('chi-siamo')]: page('Chi siamo', [{ id: 'a', type: 'text', body: 'Testo' }]) }
  const published = { [file('a')]: linked('A', 'x'), [file('en/a')]: linked('A en', 'x') }

  it('start with the content of the original and lead to each other', async () => {
    const { run, files } = setup(site)
    const view = await run(translate('chi-siamo', 'en/about-us'))

    expect(changed(view).sort()).toEqual([file('chi-siamo'), file('en/about-us')])
    expect(find(view, 'en/about-us')).toMatchObject({ title: 'About us', state: 'new', document: { areas: { main: [{ body: 'Testo' }] } }, translations: { it: 'chi-siamo', de: null } })
    expect(find(view, 'chi-siamo').translations).toEqual({ en: 'en/about-us', de: null })
    expect(view.changes.find(({ path }) => path === file('en/about-us'))).toMatchObject({ language: 'en' })
    await run(translate('en/about-us', 'de/uber-uns'))
    await run({ type: 'publish' })
    expect(new Set([files[file('chi-siamo')], files[file('en/about-us')], files[file('de/uber-uns')]].map((text) => JSON.parse(text).translationGroup)).size).toBe(1)
  })

  it.each<[string, string, ContentAction]>([
    ['an address in use', 'address-taken', translate('a', 'en/a')], ['an address of another language', 'address-other-language', { ...translate('b', 'about'), language: 'en' } as ContentAction],
    ['a language already translated', 'translation-taken', translate('a', 'en/new')], ['its own language', 'translation-taken', { type: 'create-translation', source: 'b', slug: 'c', title: 'C', language: 'it' }],
    ['no title', 'title-required', translate('b', 'en/b', ' ')], ['a missing original', 'content-missing', translate('z', 'en/z')],
    ['a link to a language already translated', 'translation-taken', link('a', 'en/b')], ['a link in the same language', 'translation-taken', link('a', 'b')],
  ])('are refused with %s, changing nothing', async (_scenario, code, action) => {
    const { run } = setup({ ...published, [file('b')]: page('B'), [file('en/b')]: page('B') })

    await expect(run(action)).rejects.toMatchObject({ code })
    expect((await run({ type: 'open' })).changes).toEqual([])
  })

  it('leave nothing to publish when discarded, unlinked, or deleted before publishing', async () => {
    const { run } = setup({ ...site, [file('en/b')]: page('B') })
    await run(translate('chi-siamo', 'en/about-us'))
    expect((await run(discard('en/about-us'))).changes).toEqual([])
    await run(translate('chi-siamo', 'en/about-us'))
    expect((await run(remove('en/about-us'))).changes).toEqual([])
    await run(link('chi-siamo', 'en/b'))
    expect((await run(unlink('en/b'))).changes).toEqual([])
    await run(link('chi-siamo', 'en/b'))
    expect((await run(unlink('chi-siamo'))).changes).toEqual([])
  })

  it('are still linked after a move, and after an edit from an older view', async () => {
    const { run } = setup(published)
    await run({ type: 'move-page', slug: 'en/a', newSlug: 'en/b' })
    const view = await run({ type: 'save-page', slug: 'a', base: published[file('a')], document: { title: 'Nuovo', layout: 'standard', areas: { main: [] } } })

    expect(find(view, 'a')).toMatchObject({ title: 'Nuovo', translations: { en: 'en/b' } })
  })

  it('are still linked to each other after the original is deleted', async () => {
    const { run } = setup({ ...published, [file('de/a')]: linked('A de', 'x') })
    const view = await run(remove('a'))

    expect(find(view, 'en/a').translations).toEqual({ it: null, de: 'de/a' })
    expect(changed(view)).toEqual([file('a')])
  })

  it('are linked again when a deletion is discarded, unlinking the Page created in the meantime', async () => {
    const { run } = setup(published)
    await run(remove('en/a'))
    const before = await run(translate('a', 'en/new', 'New'))
    expect(before.changes.find(({ path }) => path === file('en/a'))).toMatchObject({ kind: 'deleted', unlinkedPages: ['New'] })
    const view = await run(discard('en/a'))

    expect(find(view, 'a').translations).toMatchObject({ en: 'en/a' })
    expect(find(view, 'en/new').translations).toMatchObject({ it: null })
    expect(changed(view)).toEqual([file('en/new')])
  })

  it('are no longer linked when the change of the original is discarded, as announced', async () => {
    const { run } = setup(site)
    const before = await run(translate('chi-siamo', 'en/about-us'))
    expect(before.changes.map(({ path, unlinkedPages }) => [path, unlinkedPages])).toEqual(expect.arrayContaining([[file('chi-siamo'), ['About us']], [file('en/about-us'), []]]))
    const view = await run(discard('chi-siamo'))

    expect(changed(view)).toEqual([file('en/about-us')])
    expect(find(view, 'en/about-us').translations).toMatchObject({ it: null })
    expect(find(view, 'en/about-us').document).not.toHaveProperty('translationGroup')
  })

  it('consider the changes saved in another tab', async () => {
    const fake = setup(site)
    await fake.run({ type: 'open' })
    const other = fake.open()
    await other.execute('owner', 'site', translate('chi-siamo', 'en/about-us'))

    await expect(fake.run(translate('chi-siamo', 'en/another'))).rejects.toMatchObject({ code: 'translation-taken' })
    expect(find(await fake.run(translate('chi-siamo', 'de/uber-uns')), 'chi-siamo').translations).toEqual({ en: 'en/about-us', de: 'de/uber-uns' })
  })

  it('stay linked when a tab opened before the link saves the original', async () => {
    const fake = setup(site)
    const view = await fake.run({ type: 'open' })
    const original = find(view, 'chi-siamo')
    await fake.open().execute('owner', 'site', translate('chi-siamo', 'en/about-us'))
    await fake.run({ type: 'save-page', slug: 'chi-siamo', base: original.source, document: { ...original.document!, title: 'Nuovo' } })

    expect(find(await fake.run({ type: 'open' }), 'chi-siamo')).toMatchObject({ title: 'Nuovo', translations: { en: 'en/about-us' } })
  })

  it('cannot include a file that is not readable, and say so', async () => {
    const { run } = setup({ [file('a')]: page('A'), [file('en/a')]: '{ broken' })

    await expect(run(link('a', 'en/a'))).rejects.toMatchObject({ code: 'content-invalid' })
  })

  it('lose a group left blank by a developer when unlinked', async () => {
    const { run, change } = setup({ [file('a')]: linked('A', ' '), [file('b')]: linked('B', ' ') }, undefined)
    await expect(change(three)).rejects.toMatchObject({ code: 'translation-conflict' })
    await run(unlink('a'))
    await run(unlink('b'))
    await run({ type: 'publish' })

    expect((await change(three)).languages).toEqual(three)
  })

  it('in one language stop publishing and are named', async () => {
    const { run } = setup({ ...published, [file('en/copy')]: linked('Copia', 'x') })
    const view = await run({ type: 'create-page', title: 'B', slug: 'b' })
    expect(view.translationConflicts).toEqual([['en/a', 'en/copy']])
    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'translation-conflict', message: 'en/a, en/copy' })

    await run(unlink('en/copy'))
    expect((await run({ type: 'publish' })).changes).toEqual([])
  })

  it('are ignored in a site with one language', async () => {
    const { run } = setup({ ...published, [file('b')]: linked('B', 'x') }, undefined)
    const view = await run({ type: 'create-page', title: 'C', slug: 'c' })

    expect(view.translationConflicts).toEqual([])
    expect((await run({ type: 'publish' })).changes).toEqual([])
  })
})

describe('addresses', () => {
  it.each<[string, ContentAction]>([
    ['a new Page at the home of another language', { type: 'create-page', title: 'En', slug: 'en' }],
    ['a new Page below another language', { type: 'create-page', title: 'A', slug: 'en/x' }],
    ['a new Page outside its language', { type: 'create-page', title: 'A', slug: 'x', language: 'en' }],
    ['a Page moved to another language', { type: 'move-page', slug: 'a', newSlug: 'en/x' }],
    ['the home of a language moved outside it', { type: 'move-page', slug: 'en', newSlug: 'home' }],
  ])('refuse %s', async (_scenario, action) => {
    const { run } = setup({ [file('a')]: page('A'), [file('en')]: page('Home') })

    await expect(run(action)).rejects.toMatchObject({ code: 'address-other-language' })
  })

  it('accept a Page in its language and the deletion of a home', async () => {
    const { run } = setup({ [file('en')]: page('Home') })
    await run({ type: 'create-page', title: 'Contact', slug: 'en/contact', language: 'en' })

    expect((await run(remove('en'))).pages.map(({ slug }) => slug)).toEqual(['en/contact'])
  })
})

it('restores the item of an English Page only in the English menu', async () => {
  const menus = [menu('main', undefined, 'a'), menu('main', 'en', 'en/a')]
  const { run } = setup({ [file('a')]: page('A'), [file('en/a')]: page('A'), 'bro/navigation.json': JSON.stringify(menus) })
  await run(remove('en/a'))

  expect(await run(discard('en/a'))).toMatchObject({ changes: [], menus })
})
