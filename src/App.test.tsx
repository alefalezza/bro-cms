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

const banner = () => within(screen.getByRole('banner'))

function open(path = '/') {
  window.history.replaceState({}, '', `/bro-cms/#${path}`)
  render(<StrictMode><App /></StrictMode>)
}

beforeEach(() => {
  vi.resetAllMocks()
  // jsdom has no `matchMedia`.
  window.matchMedia = () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList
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
    await userEvent.type(screen.getByLabelText('Token GitHub'), ' new-token ')
    await userEvent.click(screen.getByRole('button', { name: 'Connetti' }))

    expect(await screen.findByRole('link', { name: /Il mio sito/ })).toBeTruthy()
    expect(localStorage.getItem(githubTokenStorageKey)).toBe('new-token')
  })

  it('does not blame the token when GitHub is unreachable during login', async () => {
    localStorage.clear()
    validateGitHubToken.mockRejectedValue(new CmsError('unavailable'))
    open()
    await userEvent.type(screen.getByLabelText('Token GitHub'), 'new-token')
    await userEvent.click(screen.getByRole('button', { name: 'Connetti' }))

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

    expect(await screen.findByRole('heading', { name: 'Connetti GitHub' }, { timeout: 2000 })).toBeTruthy()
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
    expect(await screen.findByRole('heading', { name: 'Connetti GitHub' })).toBeTruthy()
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
