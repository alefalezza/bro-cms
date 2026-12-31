import type { ChangeFunction, ReadFunction } from 'bro-ai-assistant'
import { describe, expect, it, vi } from 'vitest'
import sections from '../../site/bro/sections.json'
import { parseSiteDefinition, type PageDocument, type Section } from '../../site/bro/astro/contract'
import { CmsError } from '../cmsError'
import type { PageView } from '../content/contentView'
import type { AssistantSite } from './assistantSite'
import { createFunctions } from './functions'
import { guide } from './guide'
import { describeSite } from './siteData'

const text = (id: string, body: string): Section => ({ id, type: 'text', body })
const document = (...main: Section[]): PageDocument => ({ title: 'Chi siamo', layout: 'standard', areas: { main } })
const pageView = (slug: string, page: PageDocument | null, view: Partial<PageView> = {}): PageView => ({
  slug, title: page?.title ?? slug, address: `/${slug}/`, source: null, state: 'published', document: page, error: null, problems: [], overriddenBy: null, translations: {}, ...view,
})

/** Site held in memory, with the Page `chi-siamo`. */
function createSite(page: PageDocument, state: Partial<ReturnType<AssistantSite['read']>> = {}) {
  const documents: Record<string, PageDocument | null> = { 'chi-siamo': page }
  const status = { isLocked: false, isSaved: true, screen: 'pages/chi-siamo' }
  const createPage = vi.fn<AssistantSite['createPage']>().mockResolvedValue()
  const site: AssistantSite = {
    read: () => ({
      definition: parseSiteDefinition(sections), menus: [], languages: null, pagesPrefix: '', images: ['/images/team.jpg'], developerPages: ['/blog/'],
      pages: Object.entries(documents).map(([slug, content]) => pageView(slug, content)), ...state,
    }),
    readDocument: (slug) => documents[slug] ?? null,
    openScreen: () => status.screen,
    isLocked: () => status.isLocked,
    saveDocument: async (slug, next) => { documents[slug] = next; return status.isSaved },
    createPage,
  }
  const find = (name: string) => createFunctions(site).find((candidate) => candidate.name === name)!
  const options = { signal: new AbortController().signal }
  return {
    site, documents, status, createPage,
    main: () => documents['chi-siamo']!.areas.main,
    read: (name: string, input: object = {}) => (find(name) as ReadFunction).run(input as never, options),
    /** Throws synchronously when the change is refused before it is shown. */
    propose: async (name: string, input: object) => (find(name) as ChangeFunction).prepare({ slug: 'chi-siamo', ...input } as never, options),
  }
}

describe('Changes of a section', () => {
  it('shows only the fields that change and preserves everything else in the file', async () => {
    const site = createSite({ ...document({ id: 'a', type: 'hero', title: 'Ciao', text: 'Vecchio', note: 'dev' }, text('b', 'Altro')), custom: 1 })
    const change = await site.propose('edit_section', { section: 'a', values: { title: 'Ciao', text: 'Nuovo' } })
    expect(change).toMatchObject({ title: 'Modifica la sezione «Testata» della pagina «Chi siamo» (/chi-siamo/)', values: [{ label: 'Sottotitolo', before: 'Vecchio', after: 'Nuovo' }] })
    expect(site.main()[0].text).toBe('Vecchio')

    await change.apply()
    expect(site.documents['chi-siamo']).toEqual({ ...document({ id: 'a', type: 'hero', title: 'Ciao', text: 'Nuovo', note: 'dev' }, text('b', 'Altro')), custom: 1 })
  })

  it('keeps what the User has written meanwhile in other fields and sections, also if the model repeats their old value', async () => {
    const site = createSite(document({ id: 'a', type: 'hero', title: 'Ciao', text: 'Vecchio' }, text('b', 'Altro')))
    const change = await site.propose('edit_section', { section: 'a', values: { title: 'Ciao', text: 'Nuovo' } })
    site.documents['chi-siamo'] = document({ id: 'a', type: 'hero', title: 'Salve', text: 'Vecchio' }, text('b', 'Mio'))
    await change.apply()
    expect(site.main()).toEqual([{ id: 'a', type: 'hero', title: 'Salve', text: 'Nuovo' }, text('b', 'Mio')])
  })

  it.each([
    ['the field has changed', document(text('a', 'Mio'))],
    ['the section has been deleted', document()],
    ['the page has been deleted', null],
  ])('changes nothing when %s meanwhile', async (_scenario, current) => {
    const site = createSite(document(text('a', 'Vecchio')))
    const change = await site.propose('edit_section', { section: 'a', values: { body: 'Nuovo' } })
    site.documents['chi-siamo'] = current
    await expect((async () => change.apply())()).rejects.toThrow(/changed|exists/)
    expect(site.documents['chi-siamo']).toBe(current)
  })

  it('changes nothing while Bro is publishing', async () => {
    const site = createSite(document(text('a', 'Vecchio')))
    const change = await site.propose('edit_section', { section: 'a', values: { body: 'Nuovo' } })
    site.status.isLocked = true
    await expect((async () => change.apply())()).rejects.toThrow('busy')
    expect(site.main()).toEqual([text('a', 'Vecchio')])
  })

  it('does not report as done a change that the browser has not saved', async () => {
    const site = createSite(document(text('a', 'Vecchio')))
    const change = await site.propose('edit_section', { section: 'a', values: { body: 'Nuovo' } })
    site.status.isSaved = false
    await expect(change.apply()).rejects.toThrow('could not save')
  })

  it('shows a list with the labels of its fields', async () => {
    const site = createSite(document({ id: 'a', type: 'cards', items: [{ title: 'Uno' }] }))
    const { values } = await site.propose('edit_section', { section: 'a', values: { items: [{ title: 'Uno', link: '/contatti/' }, { title: 'Due' }] } })
    expect(values).toEqual([{ label: 'Schede', before: 'Schede 1\nTitolo: Uno', after: 'Schede 1\nTitolo: Uno\nCollegamento: /contatti/\n\nSchede 2\nTitolo: Due' }])
  })
})

describe('Values that the assistant cannot write', () => {
  const cards = (...items: object[]): Section => ({ id: 'a', type: 'cards', items })
  it.each<[string, Section, object, string]>([
    ['an unknown field', text('a', 'x'), { color: 'red' }, 'no field "color"'],
    ['the id of the section', text('a', 'x'), { id: 'z' }, 'no field "id"'],
    ['an option that does not exist', { id: 'a', type: 'text-image' }, { imagePosition: 'top' }, 'options'],
    ['an image outside the site', { id: 'a', type: 'hero' }, { image: 'https://example.com/x.png' }, 'read_images'],
    ['a script', text('a', 'x'), { body: 'Ciao <script>alert(1)</script>' }, 'HTML is not allowed'],
    ['a new content for a script already there', text('a', 'Ciao <script>old()</script>'), { body: 'Ciao <script>bad()</script>' }, 'contains HTML'],
    ['a harmful link', text('a', 'x'), { body: '[qui](javascript:alert(1))' }, 'not a valid link'],
    ['a harmful link written as a reference', text('a', 'x'), { body: '[qui][r]\n\n[r]: javascript:alert(1)' }, 'not a valid link'],
    ['a harmful link written with entities', text('a', 'x'), { body: '[qui](java&#115;cript:alert(1))' }, 'not a valid link'],
    ['an image of another site in a text', text('a', 'x'), { body: '![x](https://example.com/x.png)' }, 'not in the site'],
    ['an unknown field in an item', cards({ title: 'Uno' }), { items: [{ title: 'Uno', color: 'red' }] }, 'no field "items[0].color"'],
    ['another wrong link in place of a wrong one', cards({ title: 'Uno', link: 'x' }), { items: [{ title: 'Uno', link: 'javascript:alert(1)' }] }, '"items[0].link" is not a valid link'],
    ['a script in an item', cards({ title: 'Uno' }), { items: [{ title: 'Uno', text: '<script>bad()</script>' }] }, 'HTML is not allowed'],
    ['a list without the HTML it contains', cards({ title: 'Uno', text: '<b>x</b>' }), { items: [{ title: 'Uno', text: 'x' }] }, 'contains HTML'],
    ['a list in place of something else', { id: 'a', type: 'cards', items: 'testo' }, { items: [{ title: 'Due' }] }, 'does not contain a list'],
    ['the same list with its properties in another order', cards({ title: 'Uno', text: 'x' }), { items: [{ text: 'x', title: 'Uno' }] }, 'already has these values'],
    ['a part of a section too long to be read', text('a', 'parola '.repeat(6000)), { body: 'parola' }, 'too long'],
    ['a list with data unknown to Bro', cards({ title: 'Uno', note: 'dev' }), { items: [{ title: 'Due' }] }, 'does not know'],
  ])('refuses %s without showing it', async (_scenario, section, values, reason) => {
    const site = createSite(document(section))
    await expect(site.propose('edit_section', { section: 'a', values })).rejects.toThrow(reason)
  })

  it('accepts line breaks, images of the site, and an address that was already in the text', async () => {
    const site = createSite(document(text('a', '![x](https://example.com/x.png)')))
    const body = 'Prima<br>dopo\n\n<br>\nancora ![x](https://example.com/x.png) ![y](/images/team.jpg) [qui](/contatti/)'
    await (await site.propose('edit_section', { section: 'a', values: { body } })).apply()
    expect(site.main()).toEqual([text('a', body)])
  })

  it('accepts a list that keeps the item with HTML as it was, in another place', async () => {
    const site = createSite(document(cards({ title: 'Uno', text: '<b>x</b>' })))
    const items = [{ title: 'Zero' }, { title: 'Uno', text: '<b>x</b>' }]
    await (await site.propose('edit_section', { section: 'a', values: { items } })).apply()
    expect(site.main()).toEqual([cards(...items)])
  })
})

describe('New sections and pages', () => {
  it('adds a section where asked, and names what is missing', async () => {
    const site = createSite(document(text('a', 'Uno'), text('b', 'Due')))
    const change = await site.propose('add_section', { area: 'main', type: 'text-image', values: { body: 'Nuovo' }, after: 'a' })
    expect(change.values).toEqual([{ label: 'Testo', after: 'Nuovo' }, { label: 'Da completare prima di pubblicare', after: 'Immagine' }])
    await change.apply()
    expect(site.main()).toEqual([text('a', 'Uno'), { id: expect.stringMatching(/^\w{8}$/), type: 'text-image', body: 'Nuovo' }, text('b', 'Due')])
  })

  it('creates a page with the language of its address', async () => {
    const site = createSite(document(), { languages: { default: 'it', others: ['en'] } })
    const change = await site.propose('create_page', { title: 'Services', slug: 'en/services' })
    expect(change.values).toContainEqual({ label: 'Indirizzo', after: '/en/services/' })
    await change.apply()
    expect(site.createPage).toHaveBeenCalledWith({ title: 'Services', slug: 'en/services', language: 'en' })
  })

  it.each([['of another page', 'chi-siamo', 'in use'], ['of a page of the developers', 'blog', 'in use'], ['that is not valid', 'Città', 'not a valid slug']])('refuses an address %s', async (_scenario, slug, reason) => {
    await expect(createSite(document()).propose('create_page', { title: 'x', slug })).rejects.toThrow(reason)
  })

  it('tells the model why Bro did not create a page', async () => {
    const site = createSite(document())
    site.createPage.mockRejectedValue(new CmsError('address-taken', '/servizi/'))
    const change = await site.propose('create_page', { title: 'x', slug: 'servizi' })
    await expect(change.apply()).rejects.toThrow('/servizi/')
  })

  it('changes the title of a page, unless it has changed meanwhile', async () => {
    const site = createSite(document())
    const change = await site.propose('edit_page_title', { title: 'Noi' })
    await change.apply()
    expect(site.documents['chi-siamo']!.title).toBe('Noi')
    await expect((async () => change.apply())()).rejects.toThrow('has changed')
  })
})

describe('What the assistant knows', () => {
  it('reads a long page one section at a time', async () => {
    const long = 'parola '.repeat(4000)
    const site = createSite(document(text('a', long), text('b', long)))
    const page = JSON.stringify(site.read('read_page', { slug: 'chi-siamo' }))
    expect(page).toContain('too long')
    expect(page.length).toBeLessThan(5000)
    expect(site.read('read_page', { slug: 'chi-siamo', section: 'b' })).toMatchObject({ section: { id: 'b', body: long } })
  })

  it('explains why a page cannot be read or changed', async () => {
    const site = createSite(document(), { pages: [pageView('rotta', null, { error: 'Unexpected token' })] })
    expect(() => site.read('read_page', { slug: 'rotta' })).toThrow('Unexpected token')
    await expect(site.propose('edit_page_title', { slug: 'rotta', title: 'x' })).rejects.toThrow('Unexpected token')
    expect(() => site.read('read_page', { slug: 'manca' })).toThrow('no page')
  })

  it('sends at most the stated number of pages, starting from those in use', () => {
    const pages = Array.from({ length: 60 }, (_, index) => pageView(`p${index}`, null, index === 59 ? { state: 'modified' } : {}))
    const { site, status } = createSite(document(), { pages })
    status.screen = 'pages/p58'
    const data = describeSite(site, 'compact')
    expect(data).toMatchObject({ openPage: 'p58', pagesNotShown: 10 })
    expect(data.pages.slice(0, 3).map(({ slug }) => slug)).toEqual(['p58', 'p59', 'p0'])
    expect(describeSite(site, 'full').pages).toHaveLength(60)
  })

  it('can read every chapter of the guide', async () => {
    expect(guide.length).toBeGreaterThanOrEqual(12)
    expect(guide.map(({ title }) => title)).toContain('Pubblicare')
    for (const { load } of guide) expect(await load()).toMatch(/^# /)
  })
})
