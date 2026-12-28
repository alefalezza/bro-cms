// @vitest-environment jsdom

import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteFile } from '../../activation/siteFiles'
import { adapterVersions } from '../../content/adapterVersions'
import { page } from '../../test/fakeSite'
import { openContentArea as open, publish } from '../../test/openContentArea'

vi.mock('../../preview/previewClient', () => ({ createPreviewClient: () => ({ render: vi.fn(), dispose() {} }) }))

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const configFile = 'bro/config.json'
const config = (languages?: unknown) => ({ [configFile]: JSON.stringify({ version: '1.0.0', websiteName: 'Site', framework: 'astro', languages }) })
const three = config({ default: 'it', others: ['en', 'de'] })
const file = (slug: string) => `bro/pages/${slug}.json`
const linked = (title: string, group = 'x') => JSON.stringify({ ...JSON.parse(page(title)), translationGroup: group })
const menus = (...list: [name: string, language: string | undefined, label: string, slug: string][]) =>
  ({ 'bro/navigation.json': JSON.stringify(list.map(([name, language, label, slug]) => ({ name, language, pageTree: [{ label, slug, children: [] }] }))) })
const languagesIn = (files: Record<string, string>) => JSON.parse(files[configFile]).languages
const click = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const confirmAll = () => vi.spyOn(window, 'confirm').mockReturnValue(true)

describe('Languages section', () => {
  it('turns languages on, saying which Pages will change language', async () => {
    const { files } = open('languages', { ...config(), [file('a')]: page('A'), [file('en/b')]: page('B'), [file('en/c')]: page('C') })
    await click('Attiva le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    expect(screen.getByText('Inglese: /en/esempio/ (2 pagine esistenti)')).toBeTruthy()
    expect(screen.getByText(/aggiornerà nel sito questi file: bro\/astro\/content\.ts/)).toBeTruthy()
    await click('Aggiungi lingua')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 3'), 'Un’altra: indica il codice')
    await userEvent.type(screen.getByLabelText(/Codice di lingua 3/), 'pt-BR')
    await click('Salva lingue')

    expect(await screen.findByText(/^Lingue salvate/)).toBeTruthy()
    expect(languagesIn(files)).toEqual({ default: 'it', others: ['en', 'pt-br'] })
    expect(within(screen.getByRole('list', { name: 'Lingue del sito' })).getByRole('link', { name: '2 pagine' }).getAttribute('href')).toContain('/pages?lingua=en')
  })

  it.each<[string, string, string]>([
    ['with a repeated language', 'Italiano', 'due volte'], ['with a code that is not valid', 'Un’altra: indica il codice', 'codice di lingua'],
  ])('explains beside the form why settings %s are not saved', async (_scenario, option, reason) => {
    const { commits } = open('languages', config())
    await click('Attiva le lingue')
    await click('Salva lingue')
    expect(screen.getByRole('alert').textContent).toBe('Aggiungi almeno un’altra lingua.')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), option)
    if (option.startsWith('Un’altra')) await userEvent.type(screen.getByLabelText(/Codice di lingua 2/), 'inglese')
    await click('Salva lingue')

    expect(screen.getByRole('alert').textContent).toContain(reason)
    expect(commits).toEqual([])
  })

  it('refuses to remove a language with Pages and says how many', async () => {
    const { commits } = open('languages', { ...three, [file('en')]: page('Home'), [file('en/a')]: page('A') })
    await click('Modifica le lingue')
    await click('Togli inglese')
    await click('Salva lingue')

    expect((await screen.findByRole('alert')).textContent).toContain('in inglese ci sono ancora 2 pagine')
    expect(commits).toEqual([])
  })

  it('leads to publishing when the Pages of a removed language are deleted only here', async () => {
    open('pages/en', { ...three, [file('en')]: page('Home') })
    confirmAll()
    await userEvent.click(await screen.findByText('Eliminazione'))
    await click('Elimina pagina')
    await screen.findByText(/Non ci sono ancora pagine in inglese/)
    await userEvent.click(screen.getByRole('link', { name: 'Lingue' }))
    await click('Modifica le lingue')
    await click('Togli inglese')
    await click('Salva lingue')

    expect((await screen.findByRole('link', { name: 'Pubblica le modifiche' })).getAttribute('href')).toContain('/publishing')
  })

  it('names two menus that would have the same name', async () => {
    open('languages', { ...config({ default: 'it', others: ['de'] }), ...menus(['main', undefined, 'A', 'a'], ['main', 'en', 'A', 'a']), [file('a')]: page('A') })
    await click('Modifica le lingue')
    await userEvent.selectOptions(screen.getByLabelText(/Lingua predefinita/), 'Inglese')
    await click('Salva lingue')

    expect((await screen.findByRole('alert')).textContent).toContain('lo stesso nome, “main”')
  })

  it('names the file of a refusal that only a technician can correct', async () => {
    open('languages', { ...config(), [file('a')]: linked('A'), [file('b')]: '{"title":"B","translationGroup":"x"}' })
    await click('Attiva le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    await click('Salva lingue')

    expect((await screen.findByRole('alert')).textContent).toContain(file('b'))
  })

  it('refuses a language left blank and does not commit settings that are the same', async () => {
    // The simulated repository identifies these files by their content.
    const adapter = Object.fromEntries(Object.entries(adapterVersions).map(([path, versions]) => [path, versions.at(-1)!]))
    const { commits } = open('languages', { ...three, ...adapter })
    await click('Modifica le lingue')
    await click('Aggiungi lingua')
    await click('Salva lingue')
    expect(screen.getByRole('alert').textContent).toBe('Scegli la lingua 4 oppure toglila.')
    await click('Togli lingua 4')
    expect(document.activeElement?.textContent).toBe('Aggiungi lingua')
    await click('Salva lingue')

    expect(await screen.findByText('Le lingue non sono cambiate.')).toBeTruthy()
    expect(commits).toEqual([])
  })

  it('lets the User unlink the Pages of a refusal, publish, and save again', async () => {
    const { files } = open('languages', { ...config(), [file('a')]: linked('A'), [file('about')]: linked('About') })
    await click('Attiva le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    await click('Salva lingue')
    await click('Scollega: About (/about/)')
    await userEvent.click(await screen.findByRole('link', { name: 'pubblica la modifica' }))
    await publish()
    await userEvent.click(screen.getByRole('link', { name: 'Lingue' }))
    await click('Attiva le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    await click('Salva lingue')

    await screen.findByText(/^Lingue salvate/)
    expect(languagesIn(files)).toEqual({ default: 'it', others: ['en'] })
  })

  it('turns languages off after a confirmation that explains the effects', async () => {
    const { files } = open('languages', { ...three, [file('en')]: page('Home') })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    await click('Disattiva le lingue')
    expect(confirm.mock.calls[0][0]).toContain('restano online ai loro indirizzi')
    expect(languagesIn(files)).toBeDefined()
    await click('Disattiva le lingue')

    expect(await screen.findByRole('button', { name: 'Attiva le lingue' })).toBeTruthy()
    expect(languagesIn(files)).toBeUndefined()
  })

  it('explains invalid settings, which stop publishing until they are replaced', async () => {
    const { files } = open('pages/a', { ...config({ default: 'it', others: ['it'] }), [file('a')]: page('A') })
    await userEvent.type(await screen.findByLabelText(/Titolo della pagina/), 'B')
    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    expect((await screen.findByRole<HTMLButtonElement>('button', { name: /^Pubblica / })).disabled).toBe(true)
    await userEvent.click(screen.getByRole('link', { name: 'correggile' }))
    await click('Imposta di nuovo le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    await click('Salva lingue')
    await screen.findByText(/^Lingue salvate/)
    await publish()

    expect(JSON.parse(files[file('a')]).title).toBe('AB')
  })

  it('asks before replacing adapter files changed by a developer', async () => {
    const { commits, files } = open('languages', { ...config(), 'bro/astro/BroMenu.astro': 'custom' })
    await click('Attiva le lingue')
    await userEvent.selectOptions(screen.getByLabelText('Lingua 2'), 'Inglese')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    await click('Salva lingue')
    expect(confirm.mock.calls[0][0]).toContain('bro/astro/BroMenu.astro')
    expect(commits).toEqual([])
    await click('Salva lingue')

    await screen.findByText(/^Lingue salvate/)
    expect(files['bro/astro/BroMenu.astro']).toBe(siteFile('bro/astro/BroMenu.astro'))
  })

  it('shows what a technician has to add to a changed layout', async () => {
    open('languages', { ...three, 'src/layouts/BroPage.astro': '<html></html>' })

    expect(await screen.findByText(/BroAlternates page=\{page\}/)).toBeTruthy()
  })
})

describe('Pages by language', () => {
  const pages = { ...three, [file('index')]: linked('Inizio', 'h'), [file('en')]: linked('Home', 'h'), [file('en/about')]: page('About'), [file('azienda')]: page('Azienda') }

  it('shows one language at a time, with missing translations', async () => {
    open('pages', pages)
    expect((await screen.findByRole('link', { name: /^Inizio/ })).textContent).toContain('Da tradurre in: tedesco')
    expect(screen.queryByRole('link', { name: /^About/ })).toBeNull()
    const tabs = within(screen.getByRole('navigation', { name: 'Lingua' }))
    await userEvent.click(tabs.getByRole('link', { name: 'Inglese' }))

    expect(tabs.getByRole('link', { current: 'page' }).textContent).toBe('Inglese')
    expect(screen.getAllByRole('link', { name: /\/en\// }).map((link) => link.querySelector('strong')?.textContent)).toEqual(['Home', 'About'])
    await userEvent.click(tabs.getByRole('link', { name: 'Tedesco' }))
    expect(screen.getByText(/Non ci sono ancora pagine in tedesco/)).toBeTruthy()
    await userEvent.click(tabs.getByRole('link', { name: 'Italiano' }))
    expect(screen.getByRole('link', { name: /^Azienda/ })).toBeTruthy()
  })

  it('creates a Page in the language of the address, below Pages of that language', async () => {
    const { files } = open('pages?lingua=en', pages)
    await click('Nuova pagina')
    await userEvent.type(screen.getByLabelText('Titolo'), 'Contact')
    expect(screen.getByText('La pagina sarà pubblicata in /en/contact/')).toBeTruthy()
    expect(within(screen.getByLabelText('Sotto')).getAllByRole('option').map(({ textContent }) => textContent)).toEqual(['Nessuna pagina: primo livello', 'About (/en/about/)'])
    await click('Crea pagina')
    await screen.findByLabelText(/Titolo della pagina/)
    expect(screen.getByRole('link', { name: /Tutte le pagine/ }).getAttribute('href')).toContain('?lingua=en')
    await publish()

    expect(files[file('en/contact')]).toBeDefined()
  })

  it('offers to make a missing Page the home of its language, at the first level', async () => {
    open('pages?lingua=en', { ...three, [file('en/services/a')]: page('A') })
    await click('Crea pagina /en/services/')

    expect(await screen.findByLabelText('È la pagina iniziale in inglese')).toBeTruthy()
  })

  it('returns to the language of the list when a new Page is cancelled', async () => {
    open('pages?lingua=en', pages)
    await click('Nuova pagina')
    await click('Annulla')

    expect(await screen.findByRole('link', { name: /^About/ })).toBeTruthy()
  })

  it('shows the default language when the address names an unknown one', async () => {
    open('pages?lingua=fr', pages)

    expect(await screen.findByRole('link', { name: /^Azienda/ })).toBeTruthy()
  })

  it('explains that an address belongs to another language', async () => {
    open('pages', { ...three, [file('azienda')]: page('Azienda') })
    await click('Nuova pagina')
    await userEvent.type(screen.getByLabelText('Titolo'), 'En')
    await click('Crea pagina')

    expect((await screen.findByRole('alert')).textContent).toContain('altra lingua')
  })

  it('shows no trace of languages in a site with one', async () => {
    open('pages', { ...config(), [file('index')]: page('Inizio'), [file('en/about')]: page('About') })
    expect(await screen.findByRole('link', { name: /^About/ })).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Lingua' })).toBeNull()
    expect(screen.queryByText(/Da tradurre/)).toBeNull()
    await userEvent.click(screen.getByRole('link', { name: /^About/ }))
    await screen.findByLabelText(/Titolo della pagina/)
    expect(screen.queryByRole('region', { name: 'Traduzioni' })).toBeNull()
  })
})

describe('Translations of a Page', () => {
  const row = (name: string) => within(screen.getByRole('group', { name }))

  it('are created below the translated parent and lead to each other', async () => {
    const { files } = open('pages/servizi/consulenza', {
      ...three, [file('servizi')]: linked('Servizi', 's'), [file('en/services')]: linked('Services', 's'), [file('servizi/consulenza')]: page('Consulenza', [{ id: 'a', type: 'text', body: 'Testo' }]),
    })
    await screen.findByRole('region', { name: 'Traduzioni' })
    await userEvent.click(row('Inglese').getByRole('button', { name: 'Crea traduzione' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Advice')
    expect(screen.getByText('La pagina sarà pubblicata in /en/services/advice/')).toBeTruthy()
    await click('Crea pagina')

    expect((await screen.findByText(/ancora quello della pagina originale/)).textContent).toContain('Anche la pagina originale risulta modificata')
    await userEvent.click(row('Italiano').getByRole('link', { name: 'Consulenza' }))
    expect(await screen.findByRole('link', { name: 'Advice' })).toBeTruthy()
    await publish()
    expect(JSON.parse(files[file('en/services/advice')]).areas.main).toEqual([{ id: 'a', type: 'text', body: 'Testo' }])
  })

  it('link and unlink an existing Page, leaving nothing to publish', async () => {
    open('pages/contatti', { ...three, [file('contatti')]: page('Contatti'), [file('en/contact')]: page('Contact') })
    await screen.findByRole('region', { name: 'Traduzioni' })
    expect(row('Tedesco').queryByRole('button', { name: 'Collega pagina esistente' })).toBeNull()
    await userEvent.click(row('Inglese').getByRole('button', { name: 'Collega pagina esistente' }))
    await userEvent.selectOptions(screen.getByLabelText('Pagina da collegare'), 'Contact (/en/contact/)')
    await click('Collega')
    const translation = await row('Inglese').findByRole('link', { name: 'Contact' })
    await waitFor(() => expect(document.activeElement).toBe(translation))
    await userEvent.click(row('Inglese').getByRole('button', { name: 'Scollega' }))

    await waitFor(() => expect(screen.queryByLabelText(/da pubblicare/)).toBeNull())
    const create = row('Inglese').getByRole('button', { name: 'Crea traduzione' })
    await waitFor(() => expect(document.activeElement).toBe(create))
  })

  it('are not created from a content that could not be saved', async () => {
    const { api } = open('pages/a', { ...three, [file('a')]: page('A') })
    await screen.findByRole('region', { name: 'Traduzioni' })
    await userEvent.click(row('Inglese').getByRole('button', { name: 'Crea traduzione' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'New')
    vi.spyOn(api, 'content').mockRejectedValue(new Error('full'))
    await userEvent.type(screen.getByLabelText(/Titolo della pagina/), 'B')

    await screen.findByText(/salvale prima di creare una traduzione/)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Crea pagina' }).disabled).toBe(true)
  })

  it('give the home of a language an address that cannot change', async () => {
    const { files } = open('pages/index', { ...three, [file('index')]: page('Inizio') })
    await screen.findByRole('region', { name: 'Traduzioni' })
    await userEvent.click(row('Inglese').getByRole('button', { name: 'Crea traduzione' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Home')
    expect(screen.getByText('La pagina sarà pubblicata in /en/')).toBeTruthy()
    await click('Crea pagina')
    await screen.findByText(/ancora quello della pagina originale/)
    expect(screen.queryByLabelText('Indirizzo')).toBeNull()
    expect(screen.getByText(/il suo indirizzo non cambia/)).toBeTruthy()
    await publish()

    expect(files[file('en')]).toBeDefined()
  })
})

describe('Menus by language', () => {
  const pages = { [file('chi-siamo')]: linked('Chi siamo'), [file('en/about')]: linked('About us') }

  it('are created from the menu of the default language', async () => {
    const { files } = open('menus?lingua=en', { ...three, ...pages, ...menus(['main', undefined, 'Chi siamo', 'chi-siamo']) })
    expect(await screen.findByText(/i visitatori vedono quello in italiano/)).toBeTruthy()
    await click('Crea dal menu in italiano')
    expect(await screen.findByDisplayValue('About us')).toBeTruthy()
    expect(document.activeElement?.textContent).toBe('Menu principale')
    await publish()

    expect(JSON.parse(files['bro/navigation.json'])).toEqual([
      { name: 'main', pageTree: [{ label: 'Chi siamo', slug: 'chi-siamo', children: [] }] },
      { name: 'main', language: 'en', pageTree: [{ label: 'About us', slug: 'en/about', children: [] }] },
    ])
  })

  it('change only in the language shown', async () => {
    const { files } = open('menus?lingua=en', { ...three, ...pages, ...menus(['main', undefined, 'Chi siamo', 'chi-siamo'], ['main', 'en', 'About', 'en/about']) })
    await userEvent.type(await screen.findByLabelText('Testo della voce'), '!')
    await publish()

    expect(JSON.parse(files['bro/navigation.json']).map(({ pageTree }: { pageTree: { label: string }[] }) => pageTree[0].label)).toEqual(['Chi siamo', 'About!'])
  })

  it.each<[string, Record<string, string>]>([['languages are off', config()], ['its language has been removed', config({ default: 'it', others: ['de'] })]])(
    'can only be deleted when %s', async (_scenario, settings) => {
      const { files } = open('menus', { ...settings, [file('a')]: page('A'), ...menus(['main', undefined, 'A', 'a'], ['main', 'en', 'About', 'a']) })
      const unused = within(await screen.findByRole('region', { name: 'Menu di lingue non attive' }))
      expect(screen.getAllByLabelText('Testo della voce')).toHaveLength(1)
      confirmAll()
      await userEvent.click(unused.getByRole('button', { name: 'Elimina menu: Menu principale, inglese' }))
      await publish()

      expect(JSON.parse(files['bro/navigation.json'])).toHaveLength(1)
    },
  )
})

describe('Publishing with languages', () => {
  it('shows the language of each Page and what a discard unlinks', async () => {
    open('pages/chi-siamo', { ...three, [file('chi-siamo')]: page('Chi siamo') })
    await userEvent.click((await screen.findAllByRole('button', { name: 'Crea traduzione' }))[0])
    await userEvent.type(screen.getByLabelText('Titolo'), 'About us')
    await click('Crea pagina')
    await screen.findByText(/ancora quello della pagina originale/)
    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    const row = (await screen.findByRole('link', { name: 'About us' })).closest('li')!
    expect(within(row).getByText('Inglese')).toBeTruthy()
    const confirm = confirmAll()
    await click('Scarta: Chi siamo')

    expect(confirm.mock.calls[0][0]).toContain('Non saranno più collegate come traduzioni: “About us”')
  })

  it('names two translations in one language and lets the User unlink one', async () => {
    const { files } = open('publishing', { ...three, [file('a')]: linked('A'), [file('b')]: linked('Copia') })
    await click('Scollega: Copia (/b/)')
    await publish()

    expect(JSON.parse(files[file('b')])).not.toHaveProperty('translationGroup')
  })
})
