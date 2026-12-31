// @vitest-environment jsdom

import { StrictMode } from 'react'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as GitHubAuth from './auth/githubAuth'
import { githubTokenStorageKey } from './auth/githubAuth'
import { CmsError } from './cmsError'
import type { Site } from './repositories/repositorySelection'
import type { ActivationPreview } from './activation/siteActivation'
import type { ContentView } from './content/contentView'
import type { CmsClient, CmsClientOptions } from './worker/cmsClient'
import type { VersionState } from './pwa/appVersion'
import './test/dialog'
import './test/patience'

const { api, client, validateGitHubToken } = vi.hoisted(() => ({
  client: { options: {} as CmsClientOptions },
  api: {
    setToken: vi.fn<CmsClient['setToken']>(),
    listSites: vi.fn<CmsClient['listSites']>(),
    openSite: vi.fn<CmsClient['openSite']>(),
    previewActivation: vi.fn<CmsClient['previewActivation']>(),
    activateSite: vi.fn<CmsClient['activateSite']>(),
    clear: vi.fn<CmsClient['clear']>(),
    content: vi.fn<CmsClient['content']>(),
    readAsset: vi.fn<CmsClient['readAsset']>(),
    readPreviewFiles: vi.fn<CmsClient['readPreviewFiles']>(),
    readDeployment: vi.fn<CmsClient['readDeployment']>(),
    restartDeployment: vi.fn<CmsClient['restartDeployment']>(),
    countDrafts: vi.fn<CmsClient['countDrafts']>(),
  },
  validateGitHubToken: vi.fn<typeof GitHubAuth.validateGitHubToken>(),
}))

vi.mock('./worker/cmsClient', () => ({
  createCmsClient: (options: CmsClientOptions) => { client.options = options; return api },
}))
vi.mock('./auth/githubAuth', async (original) => ({ ...await original<typeof GitHubAuth>(), validateGitHubToken }))

import App from './App'
import { settings } from './assistant/settings'
import { connectModel, simulateModel } from './test/fakeModel'

const repository = {
  id: 1, nodeId: 'R_1', name: 'site', owner: 'owner', description: null, private: false, defaultBranch: 'main',
}
const configured: Site = { ...repository, status: 'configured', websiteName: 'Il mio sito' }
const content: ContentView = {
  destination: { settings: null, workflow: 'missing', customBuild: false }, definition: { layouts: [], sections: [] }, branch: 'main', pagesPrefix: '', pages: [], menus: [], menusSource: null, menuProblems: 0,
  redirects: [], redirectsSource: null, redirectProblems: 0, addedSupportFiles: [], adapterUpdates: [], languages: null, languageLayout: 'ready', hasSiteLayout: false, languageAdapterUpdates: [], translationConflicts: [], siteFiles: [], images: [], developerPages: [], changes: [],
}
const preview: ActivationPreview = {
  kind: 'existing-site', head: 'abc', branch: 'main', files: ['bro/config.json'], kept: [], layouts: ['src/layouts/Base.astro'],
  needsPrefix: false, hasWorkflow: false, customBuild: false, problems: [],
  options: { websiteName: 'site', layout: 'src/layouts/Base.astro', pagesPrefix: '', addPagesWorkflow: true },
}
const empty: Site = { ...repository, status: 'ready-to-initialize' }

/** The main heading of the presentation, whatever its words. */
const presentation = { level: 1, name: /^Il CMS/ }
const footer = () => within(screen.getByRole('contentinfo'))
const banner = () => within(screen.getByRole('banner'))

function open(path = '/') {
  window.history.replaceState({}, '', `/bro-cms/#${path}`)
  render(<StrictMode><App /></StrictMode>)
}

const openDialog = () => userEvent.click(screen.getAllByRole('button', { name: 'Connetti GitHub' })[0])

/** Opens the dialog and submits a token. */
async function connect(token = 'new-token') {
  await openDialog()
  await userEvent.type(screen.getByLabelText('Token GitHub'), token)
  await userEvent.click(screen.getByRole('button', { name: 'Connetti' }))
}

beforeEach(() => {
  vi.resetAllMocks()
  // jsdom has no `matchMedia`.
  window.matchMedia = () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList
  // jsdom does not scroll.
  window.scrollTo = vi.fn<() => void>()
  localStorage.clear()
  localStorage.setItem(githubTokenStorageKey, 'token')
  validateGitHubToken.mockResolvedValue({ login: 'owner', avatar_url: 'avatar', name: null, bio: null })
  api.setToken.mockResolvedValue(undefined)
  api.clear.mockResolvedValue(undefined)
  api.listSites.mockResolvedValue([configured])
  api.openSite.mockResolvedValue(configured)
  api.content.mockResolvedValue(content)
  api.countDrafts.mockResolvedValue(0)
})
afterEach(cleanup)

describe('link to the guide', () => {
  it.each([['without a session', null], ['with a session', 'token']])('opens the guide published beside Bro in a new tab %s', async (_scenario, token) => {
    localStorage.clear()
    if (token) localStorage.setItem(githubTokenStorageKey, token)
    open('/sites/owner/site/pages')
    const link = await banner().findByRole<HTMLAnchorElement>('link', { name: 'Guida' })

    expect(link.href).toBe(new URL('/bro-cms/documentation/', window.location.origin).href)
    expect(link.target).toBe('_blank')
  })
})

describe('GitHub session', () => {
  it('connects with a pasted token, ignoring surrounding spaces', async () => {
    localStorage.clear()
    open()
    await connect(' new-token ')

    expect(await screen.findByRole('link', { name: /Il mio sito/ })).toBeTruthy()
    expect(localStorage.getItem(githubTokenStorageKey)).toBe('new-token')
  })

  it('does not blame the token when GitHub is unreachable during login', async () => {
    localStorage.clear()
    validateGitHubToken.mockRejectedValue(new CmsError('unavailable'))
    open()
    await connect()

    expect((await screen.findByRole('alert')).textContent).toContain('GitHub non è raggiungibile')
  })

  it('keeps the saved token when GitHub is temporarily unavailable', async () => {
    validateGitHubToken.mockRejectedValue(new CmsError('unavailable'))
    open()

    expect(await screen.findByRole('link', { name: /Il mio sito/ })).toBeTruthy()
    expect(localStorage.getItem(githubTokenStorageKey)).toBe('token')
  })

  it('asks for a new token when GitHub rejects the saved one', async () => {
    validateGitHubToken.mockRejectedValue(new CmsError('unauthorized'))
    open()

    expect((await screen.findByRole('alert')).textContent).toContain('scaduto')
    expect(localStorage.getItem(githubTokenStorageKey)).toBeNull()
  })

  it('asks for a new token when GitHub rejects it during use', async () => {
    open()
    await screen.findByRole('link', { name: /Il mio sito/ })
    act(() => client.options.onUnauthorized?.())

    expect((await screen.findByRole('alert')).textContent).toContain('scaduto')
    expect(localStorage.getItem(githubTokenStorageKey)).toBeNull()
  })

  it('warns and still logs out when the Worker never answers', async () => {
    api.clear.mockReturnValue(new Promise(() => undefined))
    api.countDrafts.mockReturnValue(new Promise(() => undefined))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    open()
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }))

    expect(await screen.findByRole('heading', { name: 'Sei pronto, bro?' }, { timeout: 2000 })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(confirm.mock.calls[0][0]).toContain('Potresti avere modifiche')
    expect(localStorage.getItem(githubTokenStorageKey)).toBeNull()
  })

  it('keeps the session when the User declines to lose unpublished changes', async () => {
    api.countDrafts.mockResolvedValue(2)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    open()
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }))
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce())
    expect(localStorage.getItem(githubTokenStorageKey)).toBe('token')

    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }))
    expect(await screen.findByRole('heading', { name: 'Sei pronto, bro?' })).toBeTruthy()
  })

  it('discards the text and the reason of the rejection when the dialog is closed', async () => {
    validateGitHubToken.mockRejectedValue(new CmsError('unauthorized'))
    open()
    await userEvent.type(await screen.findByLabelText('Token GitHub'), 'half')
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    await openDialog()
    expect(screen.getByLabelText<HTMLInputElement>('Token GitHub').value).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('abandons the connection when the dialog is closed during the check', async () => {
    localStorage.clear()
    let accept!: () => void
    const user = { login: 'owner', avatar_url: 'avatar', name: null, bio: null }
    validateGitHubToken.mockReturnValueOnce(new Promise((resolve) => { accept = () => resolve(user) }))
    open()
    await connect('abandoned')
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    await act(async () => accept())
    expect(localStorage.getItem(githubTokenStorageKey)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Sei pronto, bro?' })).toBeTruthy()

    await connect()
    expect(await screen.findByRole('link', { name: /Il mio sito/ })).toBeTruthy()
    expect(localStorage.getItem(githubTokenStorageKey)).toBe('new-token')
  })

  it.each([
    ['the User logs out', async () => userEvent.click(screen.getByRole('button', { name: 'Esci' }))],
    ['GitHub rejects the token', async () => act(() => client.options.onUnauthorized?.())],
    ['the User logs out in another tab', async () => act(() => { window.dispatchEvent(new StorageEvent('storage', { key: githubTokenStorageKey, newValue: null, storageArea: localStorage })) })],
  ])('deletes the key of the assistant from memory and from the tab when %s', async (_scenario, end) => {
    simulateModel([])
    await connectModel('secret')
    sessionStorage.setItem('bro_other', 'x')
    sessionStorage.setItem('unrelated', 'x')
    open()
    await screen.findByRole('link', { name: /Il mio sito/ })
    expect(settings.hasKey).toBe(true)
    expect(sessionStorage.getItem('bro_other')).toBe('x')
    const choice = localStorage.getItem('bro_assistant')!
    await end()
    await waitFor(() => expect(sessionStorage.getItem('bro_other')).toBeNull())
    expect(localStorage.getItem('bro_assistant')).toBeNull()
    // With the same choice, a key still in memory could be used again.
    localStorage.setItem('bro_assistant', choice)
    expect(settings.hasKey).toBe(false)
    expect(sessionStorage.getItem('unrelated')).toBe('x')
  })

  it('deletes what a logout in another tab has left in this one', async () => {
    localStorage.removeItem(githubTokenStorageKey)
    sessionStorage.setItem('bro_assistant_key', '{}')
    open()
    await waitFor(() => expect(sessionStorage.getItem('bro_assistant_key')).toBeNull())
  })

  it('does not ask for a token when the Worker reports a rejection after the logout', async () => {
    open()
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }))
    await screen.findByRole('heading', { name: 'Sei pronto, bro?' })
    act(() => client.options.onUnauthorized?.())

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('presentation', () => {
  it('presents Bro on the first visit without asking for a token', () => {
    localStorage.clear()
    open()

    expect(screen.getByRole('heading', presentation)).toBeTruthy()
    expect(screen.queryByLabelText('Token GitHub')).toBeNull()
    const links = ['Leggi la guida', 'licenza MIT'].map((name) => screen.getByRole<HTMLAnchorElement>('link', { name }))
    expect(links.map(({ href, target }) => [href, target])).toEqual([
      [new URL('/bro-cms/documentation/', window.location.origin).href, '_blank'],
      ['https://github.com/alefalezza/bro-cms/blob/master/LICENSE', '_blank'],
    ])
    const astro = screen.getAllByRole<HTMLAnchorElement>('link', { name: 'Astro' })
    expect(new Set(astro.map(({ href, target }) => `${href} ${target}`))).toEqual(new Set(['https://astro.build/ _blank']))
  })

  it('says beside each claim on privacy what the assistant sends', () => {
    localStorage.removeItem(githubTokenStorageKey)
    open()

    for (const claim of [/il tuo browser parla direttamente con GitHub/, /Token e bozze restano nel tuo browser/]) {
      expect(screen.getByText(claim).textContent).toMatch(/se accendi l’assistente.* fornitore/i)
    }
    expect(screen.getByText(/Serve un account presso un fornitore di AI, che può avere un costo/)).toBeTruthy()
  })

  it('lists the features and leads to the code for contributions', () => {
    localStorage.clear()
    open()

    for (const name of ['Pagine flessibili', 'Anteprima in tempo reale', 'Gestione dei menu', 'Immagini', 'Multilingua', 'Multisito', 'SEO e GEO', 'Bozze al sicuro', 'Pubblicazione automatica', 'GitHub Pages o FTP', 'Storia completa', 'Sicurezza di un sito statico', 'Privacy completa', 'Installabile come app', 'Assistente facoltativo', 'Codice aperto']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeTruthy()
    }
    const code = screen.getByRole<HTMLAnchorElement>('link', { name: /contribuire/ })
    expect([code.href, code.target]).toEqual(['https://github.com/alefalezza/bro-cms', '_blank'])
  })

  it('promises privacy before the final invitation, and asks to write on GitHub', () => {
    localStorage.clear()
    open()

    expect(screen.getAllByRole('heading', { level: 2 }).at(-2)!.textContent).toBe('La tua privacy ci sta a cuore')
    expect(screen.getByText('Bro non usa cookie')).toBeTruthy()
    expect(screen.getByText(/Niente statistiche, niente pubblicità, nessun dato personale/)).toBeTruthy()
    const contact = screen.getByRole<HTMLAnchorElement>('link', { name: 'Scrivici su GitHub' })
    expect([contact.href, contact.target]).toEqual(['https://github.com/alefalezza/bro-cms/issues', '_blank'])
  })

  describe('row of reasons', () => {
    /** jsdom has no layout: five cards 100 pixels wide, three and a part in view, so that the row ends at 170. */
    function openRow() {
      localStorage.clear()
      open()
      const row = screen.getByRole('list', { name: 'Cinque buoni motivi' })
      Object.defineProperties(row, { scrollWidth: { value: 500 }, clientWidth: { value: 330 } })
      within(row).getAllByRole('listitem').forEach((card, index) => Object.defineProperties(card, { offsetLeft: { value: index * 100 }, offsetWidth: { value: 100 } }))
      return row
    }
    const select = (name: string) => userEvent.click(screen.getByRole('button', { name }))

    it('moves by one card in both directions and starts again after the last', async () => {
      const row = openRow()
      const positions: number[] = []
      for (const name of ['Motivo successivo', 'Motivo successivo', 'Motivo successivo', 'Motivo precedente', 'Motivo precedente', 'Motivo precedente']) {
        await select(name)
        positions.push(row.scrollLeft)
      }

      expect(positions).toEqual([100, 170, 0, 170, 100, 0])
    })

    it('counts every click also while the row is still moving', async () => {
      const row = openRow()
      await select('Motivo successivo')
      row.scrollLeft = 30
      await select('Motivo successivo')

      expect(row.scrollLeft).toBe(170)
    })
  })

  it('is never shown while a saved token is being checked', () => {
    validateGitHubToken.mockReturnValue(new Promise(() => undefined))
    open()

    expect(screen.queryByRole('heading', presentation)).toBeNull()
  })

  it('opens the address of a site after the connection', async () => {
    localStorage.clear()
    open('/sites/owner/site')
    await connect()

    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()
  })

  it('leads a connected User back to the sites from its own address, even without GitHub', async () => {
    api.setToken.mockReturnValue(new Promise(() => undefined))
    validateGitHubToken.mockRejectedValue(new CmsError('unavailable'))
    open('/about')

    expect(screen.getByRole('heading', presentation)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Connetti GitHub' })).toBeNull()
    api.setToken.mockResolvedValue(undefined)
    await userEvent.click(screen.getAllByRole('link', { name: 'Vai ai tuoi siti' })[0])
    expect(await screen.findByRole('heading', { name: 'I tuoi siti' })).toBeTruthy()
  })

  it('opens the list of sites after a connection from its own address', async () => {
    localStorage.clear()
    open('/about')
    await connect()

    expect(await screen.findByRole('heading', { name: 'I tuoi siti' })).toBeTruthy()
  })

  it('asks for a new token when GitHub rejects the saved one at its own address', async () => {
    validateGitHubToken.mockRejectedValue(new CmsError('unauthorized'))
    open('/about')

    expect((await within(await screen.findByRole('dialog')).findByRole('alert')).textContent).toContain('scaduto')
  })
})

describe('address of the presentation', () => {
  it('starts from the top when its link is selected again', async () => {
    localStorage.clear()
    open('/about')
    vi.mocked(window.scrollTo).mockClear()
    await userEvent.click(footer().getByRole('link', { name: 'Che cos’è Bro' }))

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('logs out without a warning when there are no unpublished changes', async () => {
    // Like the Worker, which cannot count before it receives the token.
    api.countDrafts.mockImplementation(async () => {
      if (!api.setToken.mock.calls.length) throw new CmsError('unauthorized')
      return 0
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    open('/about')
    await userEvent.click(screen.getByRole('button', { name: 'Esci' }))

    expect(await screen.findAllByRole('button', { name: 'Connetti GitHub' })).toBeTruthy()
    expect(confirm).not.toHaveBeenCalled()
  })

  it('opens the site reached with the back button while the token was being checked', async () => {
    localStorage.clear()
    let accept!: () => void
    const user = { login: 'owner', avatar_url: 'avatar', name: null, bio: null }
    validateGitHubToken.mockReturnValueOnce(new Promise((resolve) => { accept = () => resolve(user) }))
    open('/sites/owner/site')
    await userEvent.click(footer().getByRole('link', { name: 'Che cos’è Bro' }))
    await connect()
    vi.mocked(window.scrollTo).mockClear()
    act(() => window.history.back())
    // The address of the browser changes before the page knows it: a new page starts from the top.
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalled())
    expect(window.location.hash).toBe('#/sites/owner/site')
    await act(async () => accept())

    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()
  })
})

describe('new version of Bro', () => {
  it.each([['ready', 'Aggiorna'], ['replaced', 'Ricarica']] as const)('offers it when it is %s and applies it only on request', async (state, name) => {
    const version = { apply: vi.fn<() => void>(), stop: () => {} }
    let report!: (state: VersionState) => void
    const watchVersion = (onChange: typeof report) => { report = onChange; return version }
    localStorage.clear()
    window.history.replaceState({}, '', '/bro-cms/#/')
    render(<StrictMode><App watchVersion={watchVersion} /></StrictMode>)
    expect(screen.queryByRole('button', { name })).toBeNull()

    act(() => report(state))
    expect(version.apply).not.toHaveBeenCalled()
    await userEvent.click(within(screen.getByRole('status')).getByRole('button', { name }))
    expect(version.apply).toHaveBeenCalledOnce()
  })
})

describe('footer', () => {
  it.each([
    ['without a session', '/', () => localStorage.clear(), presentation],
    ['in the list of sites', '/', () => {}, { name: 'I tuoi siti' }],
    ['in a site', '/sites/owner/site', () => {}, { name: 'Pagine' }],
  ])('links the presentation, the guide, and the code %s', async (_scenario, path, prepare, heading) => {
    prepare()
    open(path)
    await screen.findByRole('heading', heading)

    const links = footer().getAllByRole<HTMLAnchorElement>('link')
    expect(links.map(({ textContent, href, target }) => [textContent, href, target])).toEqual([
      ['Che cos’è Bro', new URL('/bro-cms/#/about', window.location.origin).href, ''],
      ['Guida', new URL('/bro-cms/documentation/', window.location.origin).href, '_blank'],
      ['GitHub', 'https://github.com/alefalezza/bro-cms', '_blank'],
    ])
  })

  it('opens the presentation also when the session cannot start', async () => {
    api.setToken.mockRejectedValue(new CmsError('unavailable'))
    open()
    await screen.findByRole('alert')
    await userEvent.click(footer().getByRole('link', { name: 'Che cos’è Bro' }))

    expect(screen.getByRole('heading', presentation)).toBeTruthy()
  })
})

describe('site list', () => {
  it('explains a failed listing and recovers on retry', async () => {
    api.listSites.mockRejectedValue(new CmsError('rate-limited'))
    open()
    expect((await screen.findByRole('alert')).textContent).toContain('troppe richieste')
    expect(screen.queryByText('Nessun repository accessibile')).toBeNull()

    api.listSites.mockResolvedValue([configured])
    await userEvent.click(screen.getByRole('button', { name: 'Riprova' }))
    expect(await screen.findByRole('link', { name: /Il mio sito/ })).toBeTruthy()
  })

  it('guides the user when the token reaches no repository', async () => {
    api.listSites.mockResolvedValue([])
    open()

    expect(await screen.findByRole('heading', { name: 'Nessun repository accessibile' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Crea un repository/ }).getAttribute('href')).toBe('https://github.com/new')
  })

  it('offers existing Astro sites and explains why others cannot be used', async () => {
    api.listSites.mockResolvedValue([
      { ...repository, name: 'astro-site', status: 'adoptable' },
      { ...repository, id: 2, name: 'backend', status: 'incompatible', reason: 'not-astro' },
    ])
    open()

    expect((await screen.findByRole('link', { name: /astro-site/ })).textContent).toContain('Sito Astro da attivare')
    expect(screen.getByText('Contiene file ma non è un progetto Astro.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /backend/ })).toBeNull()
  })

  it('filters sites by search text', async () => {
    api.listSites.mockResolvedValue([configured, { ...empty, id: 2, name: 'blog' }])
    open()
    await userEvent.type(await screen.findByRole('searchbox'), 'blog')

    expect(screen.getByRole('link', { name: /blog/ })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Il mio sito/ })).toBeNull()
  })
})

describe('site page', () => {
  it('announces the wait until the session and the site are ready', async () => {
    let connect!: () => void
    let openSite!: (site: Site) => void
    api.setToken.mockReturnValue(new Promise((resolve) => { connect = () => resolve(undefined) }))
    api.openSite.mockReturnValue(new Promise((resolve) => { openSite = resolve }))
    open('/sites/owner/site')
    expect((await screen.findByRole('status')).textContent).toBe('Avvio di Bro...')

    connect()
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Apertura del sito...'))

    openSite(configured)
    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()
    expect(screen.queryByText('Apertura del sito...')).toBeNull()
  })

  it('returns to the list when the logo is selected in a site', async () => {
    open('/sites/owner/site')
    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()

    await userEvent.click(banner().getByRole('link', { name: 'Bro CMS' }))
    expect(await screen.findByRole('heading', { name: 'I tuoi siti' })).toBeTruthy()
  })

  it('opens a selected site and returns to the list', async () => {
    open()
    await userEvent.click(await screen.findByRole('link', { name: /Il mio sito/ }))
    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()
    // A static host must receive the same path on every screen.
    expect(window.location.pathname).toBe('/bro-cms/')

    await userEvent.click(banner().getByRole('link', { name: 'Dashboard' }))
    expect(await screen.findByRole('heading', { name: 'I tuoi siti' })).toBeTruthy()
    expect(banner().queryByText('Il mio sito')).toBeNull()
    expect(banner().queryByRole('link', { name: 'Dashboard' })).toBeNull()
  })

  it('identifies the open site and links to its repository in the header', async () => {
    open('/sites/owner/site')

    expect(await banner().findByRole('heading', { name: 'Il mio sito' })).toBeTruthy()
    const link = banner().getByRole<HTMLAnchorElement>('link', { name: 'owner/site' })
    expect([link.href, link.target]).toEqual(['https://github.com/owner/site', '_blank'])
  })

  it('shows no sections for a repository that cannot be used', async () => {
    api.openSite.mockResolvedValue({ ...repository, status: 'incompatible', reason: 'not-astro' })
    open('/sites/owner/site')

    expect(await screen.findByRole('heading', { name: 'Repository non utilizzabile' })).toBeTruthy()
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('starts the GitHub session before opening a site from its URL', async () => {
    open('/sites/owner/site')

    expect(await screen.findByRole('heading', { name: 'Il mio sito' })).toBeTruthy()
    expect(api.setToken.mock.invocationCallOrder[0]).toBeLessThan(api.openSite.mock.invocationCallOrder[0])
    expect(api.openSite).toHaveBeenCalledWith('owner', 'site')
  })

  it('explains that the repository in the URL is not accessible', async () => {
    api.openSite.mockRejectedValue(new CmsError('not-found'))
    open('/sites/owner/missing')

    expect((await screen.findByRole('alert')).textContent).toContain('Il repository non esiste')
    expect(banner().getByRole('heading', { name: 'missing' })).toBeTruthy()
    expect(banner().getByRole('link', { name: 'owner/missing' })).toBeTruthy()
  })
})

describe('site activation', () => {
  beforeEach(() => {
    api.openSite.mockResolvedValue({ ...repository, status: 'adoptable' })
    api.previewActivation.mockImplementation(async (_owner, _name, options) => ({ ...preview, options: options ?? preview.options }))
    api.activateSite.mockResolvedValue(configured)
  })

  it('shows the files to add and activates with the chosen options and reviewed commit', async () => {
    open('/sites/owner/site')
    const name = await screen.findByLabelText('Nome del sito')
    expect(screen.getByText('bro/config.json')).toBeTruthy()
    expect(banner().getByRole('heading', { name: 'site' })).toBeTruthy()
    expect(screen.queryByRole('navigation')).toBeNull()
    await userEvent.clear(name)
    await userEvent.type(name, 'Caffè')
    await userEvent.selectOptions(screen.getByRole('combobox'), '')
    await userEvent.click(screen.getByRole('checkbox', { name: /GitHub Pages/ }))
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Attiva Bro' })
    await waitFor(() => expect(button.disabled).toBe(false))
    await userEvent.click(button)

    expect(await screen.findByRole('heading', { name: 'Pagine' })).toBeTruthy()
    expect(banner().getByRole('heading', { name: 'Il mio sito' })).toBeTruthy()
    expect(api.activateSite).toHaveBeenCalledWith('owner', 'site', {
      websiteName: 'Caffè', layout: null, pagesPrefix: '', addPagesWorkflow: false,
    }, 'abc')
  })

  it('prevents activation and lists existing files that conflict', async () => {
    api.previewActivation.mockResolvedValue({ ...preview, problems: [{ kind: 'conflict', paths: ['src/layouts/BroPage.astro'] }] })
    open('/sites/owner/site')

    expect((await screen.findByRole('list', { name: 'Da risolvere' })).textContent).toContain('src/layouts/BroPage.astro')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Attiva Bro' }).disabled).toBe(true)
  })

  it('explains a failed activation and keeps the choices on retry', async () => {
    api.activateSite.mockRejectedValue(new CmsError('conflict'))
    open('/sites/owner/site')
    const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Attiva Bro' })
    await waitFor(() => expect(button.disabled).toBe(false))
    await userEvent.click(button)
    expect((await screen.findByRole('alert')).textContent).toContain('è cambiato nel frattempo')

    await userEvent.click(screen.getByRole('button', { name: 'Riprova' }))
    expect(api.previewActivation).toHaveBeenLastCalledWith('owner', 'site', preview.options)
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
})
