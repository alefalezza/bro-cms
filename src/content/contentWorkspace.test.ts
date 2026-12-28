import { describe, expect, it, vi } from 'vitest'
import { siteFile } from '../activation/siteFiles'
import { adapterVersions } from './adapterVersions'
import type { ContentAction, ContentView } from './contentView'
import { redirectSupportFiles } from './redirects'
import type { MenuItem } from '../../site/bro/astro/contract'
import type { Redirect } from '../../site/bro/astro/redirects-contract'
import { createFakeSite, page, workflowRun } from '../test/fakeSite'

const about = 'bro/pages/chi-siamo.json'
const navigation = 'bro/navigation.json'
const redirectsFile = 'bro/redirects.json'
const text = (body: string) => ({ id: 'a', type: 'text', body })

function setup(files: Record<string, string> = { [about]: page('Chi siamo', [text('Prima')]) }) {
  const site = createFakeSite(files)
  let workspace = site.open()
  return {
    ...site,
    run: (action: ContentAction) => workspace.execute('owner', 'site', action),
    deployment: () => workspace.readDeployment('owner', 'site'),
    reload: () => { workspace = site.open(); return workspace.execute('owner', 'site', { type: 'open' }) },
  }
}
const original = page('Chi siamo', [text('Prima')])
const savePage = (title: string, body = 'Prima', base: string | null = original): ContentAction => ({
  type: 'save-page', slug: 'chi-siamo', base, document: { title, layout: 'standard', areas: { main: [text(body)] } },
})

describe('drafts', () => {
  it('restores changes after a reload without writing to GitHub', async () => {
    const { run, reload, commits } = setup()
    await run(savePage('Noi'))
    const view = await reload()

    expect(view.pages).toMatchObject([{ title: 'Noi', state: 'modified' }])
    expect(view.changes).toMatchObject([{ path: about, kind: 'modified', conflict: false }])
    expect(commits).toEqual([])
  })

  it('forgets a change that returns to the published content', async () => {
    const { run } = setup()
    await run(savePage('Noi'))

    expect((await run(savePage('Chi siamo'))).changes).toEqual([])
  })

  it('ignores the order of properties when comparing with GitHub', async () => {
    const { run } = setup()
    const document = { areas: { main: [{ body: 'Prima', type: 'text', id: 'a' }] }, layout: 'standard', title: 'Chi siamo' }

    expect((await run({ type: 'save-page', slug: 'chi-siamo', base: original, document })).changes).toEqual([])
  })

  it('counts unpublished changes but not images that nothing uses', async () => {
    const site = createFakeSite({ [about]: original })
    const workspace = site.open()
    await workspace.execute('owner', 'site', { type: 'add-image', fileName: 'a.png', bytes: new Uint8Array(1) })
    await expect(workspace.countDrafts()).resolves.toBe(0)
    void workspace.execute('owner', 'site', savePage('Noi'))

    // The pending save is included.
    await expect(workspace.countDrafts()).resolves.toBe(1)
  })

  it('saves without waiting for a slow image download', async () => {
    const site = createFakeSite({ [about]: original, 'public/images/a.png': 'blob' })
    site.inspector.readBlob = () => new Promise(() => undefined)
    const workspace = site.open()
    await workspace.execute('owner', 'site', { type: 'open' })
    void workspace.readAsset('owner', 'site', '/images/a.png')

    expect((await workspace.execute('owner', 'site', savePage('Noi'))).pages[0].title).toBe('Noi')
  })

  it('keeps other Pages editable when one is unreadable', async () => {
    const { run } = setup({ 'bro/pages/a.json': '{', [about]: page('Chi siamo') })

    expect((await run({ type: 'open' })).pages).toMatchObject([{ slug: 'a', document: null }, { title: 'Chi siamo', error: null }])
  })
})

describe('Pages', () => {
  it.each([
    ['another Bro Page', 'chi-siamo', 'address-taken'], ['a developer page', 'contatti', 'address-taken'],
    ['an invalid address', 'Chi Siamo', 'address-invalid'],
  ])('refuses to create a Page over %s', async (_scenario, slug, code) => {
    const { run } = setup({ [about]: page('Chi siamo'), 'src/pages/contatti/index.astro': '' })

    await expect(run({ type: 'create-page', title: 'Nuova', slug })).rejects.toMatchObject({ code })
    expect((await run({ type: 'open' })).changes).toEqual([])
  })

  it('identifies the developer file that replaces a Page', async () => {
    const { run } = setup({ [about]: page('Chi siamo'), 'src/pages/chi-siamo.astro': '' })

    expect((await run({ type: 'open' })).pages[0].overriddenBy).toBe('src/pages/chi-siamo.astro')
  })

  it('reports a file name that the build rejects', async () => {
    const { run } = setup({ 'bro/pages/Chi_Siamo.json': page('Chi siamo') })

    expect((await run({ type: 'open' })).pages[0].problems).toMatchObject([{ code: 'invalid-address' }])
    expect((await run({ type: 'move-page', slug: 'Chi_Siamo', newSlug: 'chi-siamo' })).pages[0].problems).toEqual([])
  })

  it('discards an address change as a whole', async () => {
    const menus = [{ name: 'main', pageTree: [{ label: 'Noi', slug: 'chi-siamo', children: [] }] }]
    const { run } = setup({ [about]: original, [navigation]: JSON.stringify(menus) })
    await run({ type: 'move-page', slug: 'chi-siamo', newSlug: 'uno' })
    const moved = await run({ type: 'move-page', slug: 'uno', newSlug: 'due' })
    expect(moved.changes.map(({ kind, path }) => [kind, path])).toEqual([
      ['modified', navigation], ['added', redirectsFile], ['moved', 'bro/pages/due.json'],
    ])

    const view = await run({ type: 'discard', path: 'bro/pages/due.json' })
    expect(view.pages).toMatchObject([{ slug: 'chi-siamo', state: 'published' }])
    expect(view.menus).toEqual(menus)
    expect(view.changes).toEqual([])
  })

  it('publishes the deletion of a Page moved to a deleted address', async () => {
    const { run, files } = setup({ 'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B') })
    await run({ type: 'delete-page', slug: 'b' })
    await run({ type: 'move-page', slug: 'a', newSlug: 'b' })
    expect((await run({ type: 'delete-page', slug: 'b' })).changes.map(({ kind }) => kind)).toEqual(['deleted', 'deleted'])
    await run({ type: 'publish' })

    expect(Object.keys(files)).toEqual(['bro/config.json', 'bro/sections.json'])
  })

  it('restores menu items when another Page returns to the discarded address', async () => {
    const pageTree = [{ label: 'A', slug: 'a', children: [] }]
    const { run } = setup({
      'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B'), [navigation]: JSON.stringify([{ name: 'main', pageTree }]),
    })
    await run({ type: 'move-page', slug: 'b', newSlug: 'c' })
    await run({ type: 'move-page', slug: 'a', newSlug: 'b' })

    expect((await run({ type: 'discard', path: 'bro/pages/b.json' })).menus?.[0].pageTree).toEqual(pageTree)
  })

  it('updates menus when the address changes and moves nested items up when the Page is deleted', async () => {
    const child = { label: 'Figlio', url: '/x/', children: [] }
    const { run, files } = setup({
      [about]: page('Chi siamo'),
      [navigation]: JSON.stringify([{ name: 'main', pageTree: [{ label: 'Noi', slug: 'chi-siamo', children: [child] }] }]),
    })
    const moved = await run({ type: 'move-page', slug: 'chi-siamo', newSlug: 'noi' })
    expect(moved.menus?.[0].pageTree[0].slug).toBe('noi')
    await run({ type: 'publish' })
    expect(Object.keys(files)).toContain('bro/pages/noi.json')
    expect(Object.keys(files)).not.toContain(about)

    expect((await run({ type: 'delete-page', slug: 'noi' })).menus?.[0].pageTree).toEqual([child])
  })
})

describe('sections', () => {
  const file = (slug: string) => `bro/pages/${slug}.json`
  const move = (slug: string, newSlug: string): ContentAction => ({ type: 'move-page', slug, newSlug })
  const section = { [file('servizi')]: page('Servizi'), [file('servizi/a')]: page('A'), [file('servizi/a/b')]: page('B'), [file('servizi-extra')]: page('Extra') }
  const item = (slug: string, children: object[] = []) => ({ label: slug, slug, children })
  const slugs = ({ pages }: ContentView) => pages.map(({ slug }) => slug).sort()

  it('move with their subpages, menus, and redirects', async () => {
    const { run, files } = setup({ ...section, [navigation]: JSON.stringify([{ name: 'main', pageTree: [item('servizi', [item('servizi/a/b')])] }]) })
    const view = await run(move('servizi', 'azienda/servizi'))

    expect(slugs(view)).toEqual(['azienda/servizi', 'azienda/servizi/a', 'azienda/servizi/a/b', 'servizi-extra'])
    expect(view.menus?.[0].pageTree).toMatchObject([{ slug: 'azienda/servizi', children: [{ slug: 'azienda/servizi/a/b' }] }])
    expect(view.redirects).toEqual([
      { from: '/servizi/', slug: 'azienda/servizi' }, { from: '/servizi/a/', slug: 'azienda/servizi/a' }, { from: '/servizi/a/b/', slug: 'azienda/servizi/a/b' },
    ])
    await run({ type: 'publish' })
    expect(files[file('azienda/servizi/a/b')]).toBe(section[file('servizi/a/b')])
    expect(files[file('servizi/a/b')]).toBeUndefined()
  })

  it('take the place of their parent without losing content', async () => {
    const { run } = setup({ [file('a/b')]: page('Uno'), [file('a/b/b')]: page('Due') })

    expect((await run(move('a/b', 'a'))).pages).toMatchObject([{ slug: 'a', title: 'Uno' }, { slug: 'a/b', title: 'Due' }])
  })

  it('stay where they are when one new address is in use, and name it', async () => {
    const { run } = setup({ ...section, 'src/pages/nuovi/a/b.astro': '' })

    await expect(run(move('servizi', 'nuovi'))).rejects.toMatchObject({ code: 'address-taken', message: '/nuovi/a/b/' })
    expect((await run({ type: 'open' })).changes).toEqual([])
  })

  it('stay where they are when the browser cannot save every draft', async () => {
    const { run, reload } = setup(section)
    await run({ type: 'open' })
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => { throw new Error('quota') })
    await expect(run(move('servizi', 'nuovi'))).rejects.toMatchObject({ code: 'storage' })
    put.mockRestore()

    expect((await run({ type: 'save-page', slug: 'servizi', base: null, document: JSON.parse(page('Servizi')) })).changes).toEqual([])
    expect((await reload()).changes).toEqual([])
  })

  it('can lose one moved Page to its previous address', async () => {
    const { run } = setup(section)
    await run(move('servizi', 'nuovi'))
    const view = await run({ type: 'discard', path: file('nuovi/a') })

    expect(slugs(view)).toEqual(['nuovi', 'nuovi/a/b', 'servizi-extra', 'servizi/a'])
    expect(view.redirects?.map(({ from }) => from)).toEqual(['/servizi/', '/servizi/a/b/'])
  })

  it('keep the subpages of a deleted Page at their addresses', async () => {
    const { run } = setup(section)

    expect(slugs(await run({ type: 'delete-page', slug: 'servizi' }))).toEqual(['servizi-extra', 'servizi/a', 'servizi/a/b'])
  })
})

describe('Pages that exchange addresses', () => {
  const swap = async (run: (action: ContentAction) => Promise<ContentView>) => {
    await run({ type: 'move-page', slug: 'a', newSlug: 'c' })
    await run({ type: 'move-page', slug: 'b', newSlug: 'a' })
    return run({ type: 'move-page', slug: 'c', newSlug: 'b' })
  }

  it('return together, so that no text is lost', async () => {
    const { run } = setup({ 'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B') })
    expect((await swap(run)).changes).toContainEqual(expect.objectContaining({ path: 'bro/pages/a.json', discardedWith: ['A'] }))

    expect(await run({ type: 'discard', path: 'bro/pages/a.json' })).toMatchObject({ changes: [], redirects: [], pages: [{ slug: 'a', title: 'A' }, { slug: 'b', title: 'B' }] })
  })

  it('stay in the menu when only the menu change is discarded', async () => {
    const menu = (first: string, second: string) => [{ name: 'main', pageTree: [first, second].map((slug) => ({ label: slug, slug, children: [] })) }]
    const { run } = setup({ 'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B'), [navigation]: JSON.stringify(menu('a', 'b')) })
    await swap(run)

    const view = await run({ type: 'discard', path: navigation })
    expect(view.menus?.[0].pageTree.map(({ slug }) => slug)).toEqual(['b', 'a'])
    expect(view.redirects).toEqual([{ from: '/b/', slug: 'a' }, { from: '/a/', slug: 'b' }])

    expect((await run({ type: 'discard', path: redirectsFile })).menus).toEqual(view.menus)
  })
})

describe('discarded deletions', () => {
  const link = (slug: string, children: MenuItem[] = []): MenuItem => ({ label: slug, slug, children })
  const menus = [{ name: 'main', pageTree: [link('a'), link('b', [link('c')]), link('d')] }]
  const redirects = [{ from: '/uno/', slug: 'b' }, { from: '/due/', url: '/x/' }]
  const files = {
    'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B'), 'bro/pages/c.json': page('C'), 'bro/pages/d.json': page('D'),
    [navigation]: JSON.stringify(menus), [redirectsFile]: JSON.stringify(redirects),
  }
  const remove = (slug: string): ContentAction => ({ type: 'delete-page', slug })
  const discard = (slug: string): ContentAction => ({ type: 'discard', path: `bro/pages/${slug}.json` })

  it('restore menu items with their children and redirects, leaving nothing to publish', async () => {
    const { run, reload } = setup(files)
    await run(remove('b'))
    await reload()

    expect(await run(discard('b'))).toMatchObject({ changes: [], menus, redirects })
  })

  it('keep the other changes to menus and redirects', async () => {
    const { run } = setup(files)
    const added = { label: 'Nuova', url: '/n/', children: [] }
    const extra = { from: '/tre/', url: '/y/' }
    const deleted = await run(remove('b'))
    await run({ type: 'save-menus', base: deleted.menusSource, menus: [{ name: 'main', pageTree: [...deleted.menus![0].pageTree, added] }] })
    await run({ type: 'save-redirects', base: deleted.redirectsSource, redirects: [...deleted.redirects!, extra] })
    const view = await run(discard('b'))

    expect(view.menus![0].pageTree).toEqual([...menus[0].pageTree, added])
    expect(view.redirects).toEqual([...redirects, extra])
  })

  it('restore only the references to the discarded Page', async () => {
    const { run } = setup(files)
    await run(remove('b'))
    await run(remove('c'))

    expect((await run(discard('b'))).menus![0].pageTree).toEqual([link('a'), link('b'), link('d')])
    expect((await run(discard('c'))).changes).toEqual([])
  })

  it('restore references when the deleted Page had moved first', async () => {
    const { run } = setup(files)
    await run({ type: 'move-page', slug: 'b', newSlug: 'e' })
    await run(remove('e'))

    expect(await run(discard('b'))).toMatchObject({ changes: [], menus, redirects })
  })

  it.each([
    ['a new Page', [{ type: 'create-page', slug: 'b', title: 'Altra' }]],
    ['a moved Page', [{ type: 'move-page', slug: 'd', newSlug: 'b' }]],
  ] satisfies [string, ContentAction[]][])('restore references when %s had taken the address', async (_scenario, actions) => {
    const { run } = setup(files)
    await run(remove('b'))
    for (const action of actions) await run(action)

    expect(await run(discard('b'))).toMatchObject({ changes: [], menus, redirects })
  })

  const saveMenu = async (run: (action: ContentAction) => Promise<ContentView>, pageTree: MenuItem[]) => {
    const view = await run({ type: 'open' })
    await run({ type: 'save-menus', base: view.menusSource, menus: [{ name: 'main', pageTree }] })
  }
  const move = (slug: string, newSlug: string): ContentAction => ({ type: 'move-page', slug, newSlug })

  it('restore references when the Page that took the address has moved on', async () => {
    const { run } = setup(files)
    await run(remove('b'))
    await run({ type: 'create-page', slug: 'b', title: 'Altra' })
    await run(move('b', 'e'))

    expect(await run(discard('e'))).toMatchObject({ changes: [], menus, redirects })
  })

  it('do not restore menu items removed by hand from a Page that moved away and back', async () => {
    const { run } = setup(files)
    await run({ type: 'save-page', slug: 'b', base: page('B'), document: JSON.parse(page('Nuovo titolo')) })
    await saveMenu(run, [link('a')])
    await run(move('b', 'e'))
    await run(move('e', 'b'))

    expect((await run(discard('b'))).menus![0].pageTree).toEqual([link('a')])
  })

  it.each([
    ['a Page is also below another one', [link('d'), link('b', [link('d')])]],
    ['a Page is also above another one', [link('b', [link('d')]), link('d')]],
  ])('put menu items back in their place when %s', async (_scenario, pageTree) => {
    const { run } = setup({ ...files, [navigation]: JSON.stringify([{ name: 'main', pageTree }]) })
    await run(remove('b'))

    expect((await run(discard('b'))).changes).toEqual([])
  })

  it('restore the published item beside a new one for the same address', async () => {
    const { run } = setup(files)
    const added = { ...link('b'), label: 'Nuova' }
    await run(remove('b'))
    await run({ type: 'create-page', slug: 'b', title: 'Altra' })
    await saveMenu(run, [link('a'), link('c'), link('d'), added])

    expect((await run(discard('b'))).menus![0].pageTree).toEqual([...menus[0].pageTree, added])
  })

  it('restore the order of the menu when a child returns before its parent', async () => {
    const { run } = setup(files)
    await run(remove('b'))
    await run({ type: 'create-page', slug: 'b', title: 'Altra' })
    await run(remove('c'))

    expect((await run(discard('c'))).menus![0].pageTree).toEqual([link('a'), link('c'), link('d')])
    expect((await run(discard('b'))).changes).toEqual([])
  })

  it('do not restore menu items removed by hand from a Page that was only edited', async () => {
    const { run } = setup(files)
    const view = await run({ type: 'open' })
    await run({ type: 'save-menus', base: view.menusSource, menus: [{ name: 'main', pageTree: [link('a')] }] })
    await run({ type: 'save-page', slug: 'b', base: page('B'), document: JSON.parse(page('Nuovo titolo')) })

    expect((await run(discard('b'))).menus![0].pageTree).toEqual([link('a')])
  })
})

describe('moved Pages', () => {
  const move = (slug: string, newSlug: string): ContentAction => ({ type: 'move-page', slug, newSlug })
  const discardPage = (slug: string): ContentAction => ({ type: 'discard', path: `bro/pages/${slug}.json` })
  const menu = (...slugs: string[]) => [{ name: 'main', pageTree: slugs.map((slug) => ({ label: 'Voce', slug, children: [] })) }]
  const twoPages = { 'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('B') }

  it('keep the published menu item and redirect when another tab has published the move', async () => {
    const { run, open } = setup({ ...twoPages, [navigation]: JSON.stringify(menu('a')) })
    await run(move('a', 'c'))
    const other = open()
    await other.execute('owner', 'site', { type: 'open' })
    await run({ type: 'publish' })
    await other.execute('owner', 'site', { type: 'save-page', slug: 'c', base: null, document: JSON.parse(page('Mia')) })
    await other.execute('owner', 'site', { type: 'open' })

    expect(await other.execute('owner', 'site', discardPage('c'))).toMatchObject({ changes: [], menus: menu('c'), redirects: [{ from: '/a/', slug: 'c' }] })
  })

  it('are published Pages like the others when edited again while another tab publishes the move', async () => {
    const { run, open, inspector, files } = setup(twoPages)
    await run(move('a', 'c'))
    const other = open()
    await other.execute('owner', 'site', { type: 'open' })
    const { commit } = inspector
    inspector.commit = async (...args) => {
      await other.execute('owner', 'site', { type: 'save-page', slug: 'c', base: null, document: JSON.parse(page('Mia')) })
      return commit(...args)
    }
    await run({ type: 'publish' })
    files['bro/pages/a.json'] = page('Altra')
    await run({ type: 'open' })

    expect((await run(move('c', 'd'))).redirects).toEqual([{ from: '/a/', slug: 'd' }, { from: '/c/', slug: 'd' }])
    expect((await run(discardPage('d'))).pages.map(({ slug, title }) => [slug, title])).toEqual([['a', 'Altra'], ['b', 'B'], ['c', 'A']])
  })

  it('include those that another tab has moved in the meantime', async () => {
    const { run, open } = setup({ ...twoPages, [navigation]: JSON.stringify(menu('a', 'b')) })
    const other = open()
    await other.execute('owner', 'site', { type: 'open' })
    await run(move('a', 'c'))
    const view = await other.execute('owner', 'site', move('b', 'd'))

    expect(view.menus).toEqual(menu('c', 'd'))
    expect(view.redirects).toEqual([{ from: '/a/', slug: 'c' }, { from: '/b/', slug: 'd' }])
  })

  it('take their address back from a new Page together with its menu item', async () => {
    const { run } = setup({ ...twoPages, [navigation]: JSON.stringify(menu('a')) })
    await run(move('a', 'c'))
    const created = await run({ type: 'create-page', slug: 'a', title: 'Nuova' })
    await run({ type: 'save-menus', menus: menu('c', 'a'), base: created.menusSource })

    expect(await run(discardPage('c'))).toMatchObject({ changes: [], menus: menu('a') })
  })

  it('name the published Page that they replace', async () => {
    const { run } = setup(twoPages)
    await run({ type: 'delete-page', slug: 'b' })

    expect((await run(move('a', 'b'))).changes).toContainEqual(expect.objectContaining({ name: 'A', kind: 'moved', replacedPage: 'B' }))
    expect((await run({ type: 'create-page', slug: 'a', title: 'Nuova' })).changes)
      .toContainEqual(expect.objectContaining({ name: 'A', kind: 'moved', replacedPage: 'B' }))
  })

  it('do not receive the menu items and redirects of the Page that they replace', async () => {
    const { run } = setup({ ...twoPages, [navigation]: JSON.stringify(menu('a', 'b')), [redirectsFile]: '[{"from":"/x/","slug":"b"}]' })
    await run({ type: 'delete-page', slug: 'b' })
    await run(move('a', 'b'))

    expect((await run({ type: 'discard', path: navigation })).menus).toEqual(menu('b'))
    expect((await run({ type: 'discard', path: redirectsFile })).redirects).toEqual([])
  })

  it('are still moves when they take the address of a Page with the same content', async () => {
    const { run, reload } = setup({ 'bro/pages/a.json': page('A'), 'bro/pages/b.json': page('A') })
    await run(move('a', 'c'))
    await run(move('b', 'a'))

    expect((await reload()).changes).toContainEqual(expect.objectContaining({ path: 'bro/pages/a.json', kind: 'moved', previousAddress: '/b/' }))
  })
})

describe('adapter update', () => {
  const [content, contract, languages] = ['bro/astro/content.ts', 'bro/astro/contract.ts', 'bro/astro/languages.ts'] as const
  const released = { [about]: original, [content]: adapterVersions[content][0], [contract]: adapterVersions[contract][0] }
  const createSubpage: ContentAction = { type: 'create-page', slug: 'chi-siamo/storia', title: 'Storia' }

  it('is part of the commit that publishes the first subpage', async () => {
    const { run, files, commits } = setup(released)
    expect((await run(createSubpage)).adapterUpdates).toEqual([content, contract, languages].map((path) => ({ path, isCustom: false })))
    await run({ type: 'publish' })

    expect(commits).toHaveLength(1)
    expect(files[content]).toBe(siteFile(content))
    expect((await run({ type: 'create-page', slug: 'chi-siamo/altro', title: 'Altro' })).adapterUpdates).toEqual([])
  })

  it('does not happen without subpages', async () => {
    const { run, commits } = setup(released)
    await run(savePage('Noi'))
    await run({ type: 'publish' })

    expect(commits[0].files.map(({ path }) => path)).toEqual([about])
  })

  it('happens when a developer added subpages that the installed version ignores', async () => {
    const { run } = setup({ ...released, 'bro/pages/a/b.json': page('B') })

    expect((await run(savePage('Noi'))).adapterUpdates).toHaveLength(3)
  })

  it('is refused while a file that the installed version ignores would break the build', async () => {
    const { run, commits } = setup({ ...released, 'bro/pages/_old/Bozza.json': page('Bozza') })
    await run(createSubpage)

    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-invalid', message: expect.stringContaining('bro/pages/_old/Bozza.json') })
    expect(commits).toEqual([])
  })

  it('replaces a file changed by a developer only after confirmation', async () => {
    const { run, files, commits } = setup({ ...released, [content]: 'custom' })
    await run(createSubpage)
    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'adapter-changed' })
    expect(commits).toEqual([])

    await run({ type: 'publish', replaceAdapter: true })
    expect(files[content]).toBe(siteFile(content))
  })

  it('asks for confirmation when only one of the files is custom and the other ignores subpages', async () => {
    const { run } = setup({ ...released, 'bro/pages/a/b.json': page('B'), [contract]: 'custom' })

    expect((await run(savePage('Noi'))).adapterUpdates).toEqual([{ path: content, isCustom: false }, { path: contract, isCustom: true }, { path: languages, isCustom: false }])
  })

  it('leaves a custom adapter alone when the site already publishes subpages', async () => {
    const { run } = setup({ ...released, 'bro/pages/a/b.json': page('B'), [content]: 'custom', [contract]: adapterVersions[contract].at(-1)! })

    expect((await run(createSubpage)).adapterUpdates).toEqual([])
  })
})

describe('redirects', () => {
  const move = (slug: string, newSlug: string): ContentAction => ({ type: 'move-page', slug, newSlug })
  const saveRedirects = (redirects: Redirect[], base: string | null = null): ContentAction => ({ type: 'save-redirects', redirects, base })

  it('lead only the published address to a Page that moves several times', async () => {
    const { run } = setup()
    await run(move('chi-siamo', 'uno'))

    expect((await run(move('uno', 'due'))).redirects).toEqual([{ from: '/chi-siamo/', slug: 'due' }])
  })

  it('include every published address when the Page moves again after publishing', async () => {
    const { run } = setup()
    await run(move('chi-siamo', 'uno'))
    await run({ type: 'publish' })

    expect((await run(move('uno', 'due'))).redirects).toEqual([{ from: '/chi-siamo/', slug: 'due' }, { from: '/uno/', slug: 'due' }])
  })

  it('disappear when the Page returns to its address', async () => {
    const { run } = setup()
    await run(move('chi-siamo', 'uno'))

    expect((await run(move('uno', 'chi-siamo'))).changes).toEqual([])
  })

  it.each([
    ['returns to its address', [move('chi-siamo', 'uno'), move('uno', 'chi-siamo')], []],
    ['stays there after a discard', [move('chi-siamo', 'uno'), { type: 'discard', path: 'bro/pages/uno.json' }], []],
    ['moves on', [move('chi-siamo', 'uno'), move('uno', 'due')], ['due', 'due']],
  ] satisfies [string, ContentAction[], string[]][])('from an address that the Page used for a moment lead to it again when it %s', async (_case, actions, moved) => {
    const published = [{ from: '/uno/', slug: 'chi-siamo' }, { from: '/altro/', url: '/x/' }]
    const { run, reload } = setup({ [about]: original, [redirectsFile]: JSON.stringify(published) })
    for (const action of actions) await run(action)
    const view = await reload()

    if (moved.length === 0) expect(view).toMatchObject({ changes: [], redirects: published })
    else expect(view.redirects).toEqual([{ from: '/uno/', slug: 'due' }, { from: '/altro/', url: '/x/' }, { from: '/chi-siamo/', slug: 'due' }])
  })

  it('deleted by the User do not return when a new Page at their address is discarded', async () => {
    const { run } = setup({ [about]: original, [redirectsFile]: '[{"from":"/uno/","slug":"chi-siamo"}]' })
    await run(saveRedirects([], '[{"from":"/uno/","slug":"chi-siamo"}]'))
    await run({ type: 'create-page', slug: 'uno', title: 'Uno' })

    expect((await run({ type: 'discard', path: 'bro/pages/uno.json' })).redirects).toEqual([])
  })

  it('are not created for a Page never published or when a developer page used the address', async () => {
    const { run } = setup({ [about]: original, 'src/pages/chi-siamo.astro': '' })
    await run({ type: 'create-page', slug: 'nuova', title: 'Nuova' })
    await run(move('nuova', 'altra'))

    expect((await run(move('chi-siamo', 'uno'))).redirects).toEqual([])
  })

  it('replace an earlier redirect from the same address', async () => {
    const { run } = setup({ [about]: original, [redirectsFile]: '[{"from":"/chi-siamo","url":"/x/"}]' })

    expect((await run(move('chi-siamo', 'uno'))).redirects).toEqual([{ from: '/chi-siamo/', slug: 'uno' }])
  })

  it('stay on the Page that moved when a new Page takes its address and moves too', async () => {
    const { run } = setup()
    await run(move('chi-siamo', 'uno'))
    await run({ type: 'create-page', slug: 'chi-siamo', title: 'Nuova' })
    const view = await run(move('chi-siamo', 'due'))

    expect(view.redirects).toEqual([{ from: '/chi-siamo/', slug: 'uno' }])
    expect((await run({ type: 'discard', path: 'bro/pages/due.json' })).pages.map(({ slug }) => slug)).toEqual(['uno'])
  })

  it('do not lead to a Page whose creation is discarded', async () => {
    const { run } = setup()
    await run({ type: 'create-page', slug: 'nuova', title: 'Nuova' })
    await run(saveRedirects([{ from: '/a/', slug: 'nuova' }]))
    await run({ type: 'save-menus', base: null, menus: [{ name: 'main', pageTree: [{ label: 'N', slug: 'nuova', children: [] }] }] })
    const view = await run({ type: 'discard', path: 'bro/pages/nuova.json' })

    expect(view).toMatchObject({ redirects: [], menus: [{ pageTree: [] }] })
  })

  it('still follow Pages with pending changes when their own changes are discarded', async () => {
    const redirects = [{ from: '/a/', slug: 'chi-siamo' }, { from: '/b/', slug: 'b' }, { from: '/uno/', slug: 'chi-siamo' }]
    const { run } = setup({ [about]: original, 'bro/pages/b.json': page('B'), [redirectsFile]: JSON.stringify(redirects) })
    await run(move('chi-siamo', 'uno'))
    await run({ type: 'delete-page', slug: 'b' })

    expect(await run({ type: 'discard', path: redirectsFile })).toMatchObject({ redirects: [{ from: '/a/', slug: 'uno' }], redirectProblems: 0 })
  })

  it('cannot use the address of a file generated by a developer endpoint', async () => {
    const { run } = setup({ [about]: original, 'src/pages/rss.xml.ts': '' })

    expect(await run(saveRedirects([{ from: '/rss.xml', slug: 'chi-siamo' }]))).toMatchObject({ redirectProblems: 1 })
  })

  it('keep following a moved Page after the discard of a new one at its previous address', async () => {
    const { run } = setup({ [about]: original, [redirectsFile]: '[{"from":"/a/","slug":"chi-siamo"}]' })
    await run(move('chi-siamo', 'uno'))
    await run({ type: 'create-page', slug: 'chi-siamo', title: 'Nuova' })
    const view = await run({ type: 'discard', path: about })

    expect(view.pages.map(({ slug }) => slug)).toEqual(['uno'])
    expect(view.redirects).toEqual([{ from: '/a/', slug: 'uno' }, { from: '/chi-siamo/', slug: 'uno' }])
  })

  it.each(['404', 'docs'])('are not created automatically from /%s/, which they cannot use', async (slug) => {
    const { run } = setup({ [`bro/pages/${slug}.json`]: page('A'), 'public/docs/index.html': 'blob' })

    expect(await run(move(slug, 'uno'))).toMatchObject({ redirects: [], redirectProblems: 0 })
  })

  it('are removed with their Page only', async () => {
    const other = { from: '/b/', url: '/x/' }
    const { run } = setup({ [about]: original, [redirectsFile]: JSON.stringify([{ from: '/a/', slug: 'chi-siamo' }, other]) })

    expect((await run({ type: 'delete-page', slug: 'chi-siamo' })).redirects).toEqual([other])
  })

  it('are published with the files that the site lacks, without replacing existing ones', async () => {
    const [existing, ...missing] = redirectSupportFiles
    const { run, files, commits } = setup({ [about]: original, [existing]: 'custom' })
    expect((await run(move('chi-siamo', 'uno'))).addedSupportFiles).toEqual(missing)
    await run({ type: 'publish' })

    expect(commits).toHaveLength(1)
    expect(files[existing]).toBe('custom')
    for (const path of missing) expect(files[path]).toBeTruthy()
    expect((await run(move('uno', 'due'))).addedSupportFiles).toEqual([])
  })

  it('add no files to a publication that does not include them', async () => {
    const { run, commits } = setup()
    expect((await run(savePage('Noi'))).addedSupportFiles).toEqual([])
    await run({ type: 'publish' })

    expect(commits[0].files.map(({ path }) => path)).toEqual([about])
  })

  it('prevent publishing while one cannot work, but not when a Page uses its address', async () => {
    const { run } = setup({ [about]: original, 'public/a.pdf': 'blob' })
    expect(await run(saveRedirects([{ from: '/a.pdf', slug: 'chi-siamo' }]))).toMatchObject({ redirectProblems: 1, changes: [{ problems: 1 }] })
    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-incomplete' })

    expect(await run(saveRedirects([{ from: '/chi-siamo/', url: '/x/' }]))).toMatchObject({ redirectProblems: 0 })
    await run({ type: 'publish' })
  })

  it('leave Pages editable but prevent publishing when the file is unreadable', async () => {
    const { run, commits } = setup({ [about]: original, [redirectsFile]: '{' })
    const view = await run(move('chi-siamo', 'uno'))

    expect(view).toMatchObject({ redirects: null, redirectProblems: 1, pages: [{ slug: 'uno' }] })
    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-incomplete' })
    expect(commits).toEqual([])
  })

  it('report a conflict when they also change on GitHub', async () => {
    const { run, files } = setup({ [about]: original, [redirectsFile]: '[]' })
    await run(saveRedirects([{ from: '/a/', slug: 'chi-siamo' }], '[]'))
    files[redirectsFile] = '[{"from":"/b/","slug":"chi-siamo"}]'

    expect((await run({ type: 'open' })).changes).toMatchObject([{ subject: 'redirects', conflict: true }])
    expect((await run({ type: 'discard', path: redirectsFile })).redirects).toEqual([{ from: '/b/', slug: 'chi-siamo' }])
  })
})

describe('images', () => {
  const add = (fileName: string, size = 3): ContentAction => ({ type: 'add-image', fileName, bytes: new Uint8Array(size) })

  it('gives an upload an unused name and publishes it only when used', async () => {
    const { run, commits } = setup({ [about]: original, 'public/images/perche.png': 'blob' })
    const { addedImage, changes } = await run(add('Perché.PNG'))
    expect(addedImage).toBe('/images/perche-2.png')
    expect(changes).toEqual([])

    await run(savePage('Chi siamo', `[foto]:\n${addedImage}`))
    await run({ type: 'publish' })
    expect(commits[0].files.map(({ path }) => path).sort()).toEqual([about, 'public/images/perche-2.png'])
  })

  it('offers file names with spaces as valid addresses', async () => {
    const { run } = setup({ [about]: original, 'public/images/La foto.png': 'blob' })

    expect((await run({ type: 'open' })).images).toEqual(['/images/La%20foto.png'])
  })

  it('renames an upload when a different image was published with the same name', async () => {
    const { run, reload, files } = setup()
    await run(add('foto.png'))
    await run(savePage('Chi siamo', '![](/images/foto.png)'))
    files['public/images/foto.png'] = 'someone-else'

    const view = await reload()
    expect(view.changes.every(({ conflict }) => !conflict)).toBe(true)
    expect(view.pages[0].document?.areas.main[0].body).toBe('![](/images/foto-2.png)')
    await run({ type: 'publish' })
    expect(files['public/images/foto.png']).toBe('someone-else')
    expect(files['public/images/foto-2.png']).toBeDefined()
  })

  it.each([['too large', add('a.png', 5 * 1024 * 1024 + 1)], ['not an image', add('a.pdf')]])('rejects a file that is %s', async (_scenario, action) => {
    await expect(setup().run(action)).rejects.toMatchObject({ code: 'image-invalid' })
  })
})

describe('publishing', () => {
  it('publishes all changes in one commit and removes the drafts', async () => {
    const { run, reload, commits } = setup()
    await run(savePage('Noi'))
    await run({ type: 'create-page', title: 'Contatti', slug: 'contatti' })
    const view = await run({ type: 'publish' })

    expect(view.changes).toEqual([])
    expect(commits).toHaveLength(1)
    expect(commits[0].files.map(({ path }) => path)).toEqual([about, 'bro/pages/contatti.json'])
    expect((await reload()).pages).toMatchObject([{ title: 'Noi', state: 'published' }, { title: 'Contatti' }])
  })

  it('keeps the drafts when GitHub rejects the commit', async () => {
    const { run, reload, state } = setup()
    await run(savePage('Noi'))
    state.rejection = new Error('rejected')

    await expect(run({ type: 'publish' })).rejects.toThrow('rejected')
    expect((await reload()).pages[0].title).toBe('Noi')
  })

  it('refuses incomplete content', async () => {
    const { run, commits } = setup()
    const { pages } = await run(savePage('Noi', ''))
    expect(pages[0].problems).toEqual([{ sectionId: 'a', path: 'body', code: 'required' }])

    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-incomplete' })
    expect(commits).toEqual([])
  })

  it('refuses to publish while a menu on GitHub names a missing Page', async () => {
    const { run, commits } = setup({ [about]: original, [navigation]: '[{"name":"main","pageTree":[{"label":"X","slug":"assente","children":[]}]}]' })
    expect((await run(savePage('Noi'))).menuProblems).toBe(1)

    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-invalid' })
    expect(commits).toEqual([])
  })

  it('keeps reporting a conflict on a new Page after further edits', async () => {
    const { run, files } = setup({})
    await run({ type: 'create-page', title: 'Mio', slug: 'chi-siamo' })
    files[about] = page('Loro')
    await run({ type: 'open' })

    expect((await run(savePage('Mio 2', 'x', null))).changes).toMatchObject([{ conflict: true }])
  })

  it('reports a conflict when the User edited an older version than the one last read', async () => {
    const { run, files } = setup()
    files[about] = page('Loro')
    await run({ type: 'open' })

    expect((await run(savePage('Mio'))).changes).toMatchObject([{ conflict: true }])
  })

  it('keeps an edit that another tab saved while publishing', async () => {
    const site = createFakeSite({ [about]: original })
    const [first, second] = [site.open(), site.open()]
    await first.execute('owner', 'site', savePage('Prima scheda'))
    const { commit } = site.inspector
    site.inspector.commit = async (...args) => {
      await second.execute('owner', 'site', savePage('Seconda scheda'))
      return commit(...args)
    }
    await first.execute('owner', 'site', { type: 'publish' })

    expect((await first.execute('owner', 'site', { type: 'open' })).pages[0].title).toBe('Seconda scheda')
  })

  it('does not overwrite a Page changed on GitHub until the User decides', async () => {
    const { run, files } = setup()
    await run(savePage('Mio'))
    files[about] = page('Loro')

    await expect(run({ type: 'publish' })).rejects.toMatchObject({ code: 'content-conflict' })
    expect((await run({ type: 'open' })).changes).toMatchObject([{ path: about, conflict: true }])
    await run({ type: 'keep-mine', path: about })
    await run({ type: 'publish' })
    expect(JSON.parse(files[about]).title).toBe('Mio')
  })

  it('publishes when only other files changed on GitHub', async () => {
    const { run, files } = setup()
    await run(savePage('Noi'))
    files['bro/pages/altra.json'] = page('Altra')
    await run({ type: 'publish' })

    expect(JSON.parse(files['bro/pages/altra.json']).title).toBe('Altra')
  })
})

describe('preview files', () => {
  const route = 'src/pages/[...broPage].astro'
  const sources = {
    [route]: "---\nimport Layout from '../layouts/Base.astro'\n---", 'src/layouts/Base.astro': '<slot />', 'src/unused.ts': 'x',
    'bro/pages/altra.json': page('Altra'),
  }

  it('include drafts and only the sources that Pages use', async () => {
    const site = createFakeSite({ [about]: original, ...sources })
    const workspace = site.open()
    await workspace.execute('owner', 'site', savePage('Bozza'))
    await workspace.execute('owner', 'site', { type: 'delete-page', slug: 'altra' })
    const { files, paths } = await workspace.readPreviewFiles('owner', 'site')

    expect(Object.keys(files).sort()).toEqual(['bro/config.json', about, 'bro/sections.json', 'src/layouts/Base.astro', route])
    expect(JSON.parse(files[about]).title).toBe('Bozza')
    expect(paths).not.toContain('bro/pages/altra.json')
  })

  it('leave out a Page after its deletion has been published', async () => {
    const site = createFakeSite({ [about]: original, ...sources })
    const workspace = site.open()
    await workspace.execute('owner', 'site', { type: 'delete-page', slug: 'altra' })
    await workspace.execute('owner', 'site', { type: 'publish' })

    expect((await workspace.readPreviewFiles('owner', 'site')).paths).not.toContain('bro/pages/altra.json')
  })

  it('read public, source, and unpublished assets but no other files', async () => {
    const site = createFakeSite({ [about]: original, 'public/a.css': 'a', 'src/b.png': 'b', '.env': 'x', 'src/c.ts': 'c' })
    const workspace = site.open()
    const read = async (address: string) => {
      const { type, bytes } = await workspace.readAsset('owner', 'site', address)
      return [type, new TextDecoder().decode(bytes)]
    }

    expect(await read('/a.css')).toEqual(['text/css', 'a'])
    await workspace.execute('owner', 'site', { type: 'add-image', fileName: 'c.png', bytes: new TextEncoder().encode('c') })
    expect(await read('/images/c.png')).toEqual(['image/png', 'c'])
    expect(await read('/@bro-preview/src/b.png')).toEqual(['image/png', 'b'])
    await expect(read('/@bro-preview/src/c.ts')).rejects.toMatchObject({ code: 'content-missing' })
    await expect(read('/missing.png')).rejects.toMatchObject({ code: 'content-missing' })
  })

  it('include the files that an adapter update adds, before and after it is published', async () => {
    const adapterRoute = "---\nimport { getBroPages } from '../../bro/astro/content'\n---"
    const old = Object.fromEntries((['bro/astro/content.ts', 'bro/astro/contract.ts'] as const).map((path) => [path, adapterVersions[path][0]]))
    const site = createFakeSite({ [about]: original, [route]: adapterRoute, ...old })
    const workspace = site.open()
    await workspace.execute('owner', 'site', { type: 'create-page', slug: 'chi-siamo/storia', title: 'Storia' })
    const before = await workspace.readPreviewFiles('owner', 'site')
    await workspace.execute('owner', 'site', { type: 'publish' })
    const after = await workspace.readPreviewFiles('owner', 'site')

    for (const { files, paths } of [before, after]) {
      expect(files['bro/astro/languages.ts']).toBe(siteFile('bro/astro/languages.ts'))
      expect(files['bro/astro/content.ts']).toBe(siteFile('bro/astro/content.ts'))
      expect(paths).toContain('bro/astro/languages.ts')
    }
  })

  it('download unchanged sources once', async () => {
    const site = createFakeSite({ [about]: original, ...sources })
    const workspace = site.open()
    await workspace.readPreviewFiles('owner', 'site')
    site.inspector.readTexts = async () => { throw new Error('Unexpected download') }
    await workspace.execute('owner', 'site', savePage('Bozza'))

    expect((await workspace.readPreviewFiles('owner', 'site')).files['src/layouts/Base.astro']).toBe('<slot />')
  })
})

describe('deployment', () => {
  const lint = '.github/workflows/lint.yml'

  it.each([
    ['none', []], ['running', [workflowRun('succeeded', lint), workflowRun('running', lint)]],
    ['failed', [workflowRun('succeeded', lint), workflowRun('failed', lint)]], ['succeeded', [workflowRun('succeeded', lint)]],
  ])('is %s according to every run when the publishing workflow is unknown', async (state, runs) => {
    const site = setup()
    site.runs.push(...runs)

    await expect(site.deployment()).resolves.toMatchObject({ state })
  })

  it('considers only the workflow installed by Bro when present', async () => {
    const site = setup({ '.github/workflows/bro-deploy.yml': '' })
    site.runs.push(workflowRun('succeeded', lint))

    await expect(site.deployment()).resolves.toMatchObject({ state: 'none', siteUrl: 'https://owner.github.io/site/' })
  })
})
