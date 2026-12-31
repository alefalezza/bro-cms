// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PreviewClient } from '../../preview/previewClient'
import '../../test/dialog'

vi.mock('../../preview/previewClient', () => ({ createPreviewClient: (): PreviewClient => ({ render: () => new Promise(() => {}), dispose() {} }) }))
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })

import '../../assistant/SiteAssistant'
import { githubTokenStorageKey } from '../../auth/githubAuth'
import { settings } from '../../assistant/settings'
import { connectModel, simulateModel } from '../../test/fakeModel'
import { page } from '../../test/fakeSite'
import { openContentArea, resizeWindow } from '../../test/openContentArea'

afterEach(() => { cleanup(); localStorage.clear(); act(() => settings.reset()); vi.restoreAllMocks() })

const about = 'bro/pages/chi-siamo.json'
const files = { [about]: page('Chi siamo', [{ id: 'a', type: 'text', body: 'Vecchio' }]) }
const button = () => screen.getByRole('button', { name: 'Assistente' })
const panel = () => screen.queryByRole('region', { name: 'Assistente' })
const preview = () => screen.queryByRole('region', { name: 'Anteprima' })

async function openAssistant(path = 'pages/chi-siamo', width = 1600) {
  const site = openContentArea(path, files, width)
  await userEvent.click(await screen.findByRole('button', { name: 'Assistente' }))
  await waitFor(() => expect(panel()).toBeTruthy())
  return site
}
async function ask(question: string) {
  await userEvent.type(screen.getByLabelText('La tua domanda'), `${question}{Enter}`)
}
const acceptConsent = async () => userEvent.click(within(await screen.findByRole('group', { name: 'Invio questa domanda?' })).getByRole('button', { name: 'Invia' }))
const confirm = async () => userEvent.click(await screen.findByRole('button', { name: 'Conferma' }))

describe('Assistant of a Site', () => {
  it('sends nothing before the consent, and turns a confirmed change into a draft', async () => {
    const { requests } = simulateModel([
      { calls: [{ name: 'read_page', input: { slug: 'chi-siamo' } }] },
      { calls: [{ name: 'edit_section', input: { slug: 'chi-siamo', section: 'a', values: { body: 'Nuovo' } } }] },
      { text: 'Ho cambiato il testo.' },
    ])
    await connectModel()
    localStorage.setItem(githubTokenStorageKey, 'github-secret')
    const { commits } = await openAssistant()
    await ask('Migliora il testo')
    expect(await screen.findByText(/anche se non ancora pubblicati/)).toBeTruthy()
    expect(requests).toHaveLength(0)

    await acceptConsent()
    const dialog = await screen.findByRole('dialog', { name: 'Confermi la modifica?' })
    expect(dialog.textContent).toMatch(/Vecchio.*Nuovo/)
    expect(screen.queryByLabelText('1 da pubblicare')).toBeNull()
    await confirm()

    expect(await screen.findByLabelText('1 da pubblicare')).toBeTruthy()
    expect(await screen.findByText('Ho cambiato il testo.', { selector: '.bro-assistant-assistant p' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Testo.*Nuovo/ })).toBeTruthy()
    expect(commits).toEqual([])
    expect(requests).toHaveLength(3)
    expect(JSON.stringify(requests)).not.toMatch(/github-secret|owner/)
    expect(requests[0].tools!.map((tool) => tool.function.name).sort()).toEqual([
      'add_section', 'create_page', 'edit_page_title', 'edit_section', 'read_document', 'read_images', 'read_menus', 'read_page', 'read_section_types',
    ])
  })

  it('creates a page and its sections also one step at a time', async () => {
    const add = (body: string) => ({ calls: [{ name: 'add_section', input: { slug: 'servizi', area: 'main', type: 'text', values: { body } } }] })
    simulateModel([
      { calls: [{ name: 'read_section_types', input: {} }] },
      { calls: [{ name: 'create_page', input: { title: 'Servizi', slug: 'servizi' } }] },
      ...['Uno', 'Due', 'Tre', 'Quattro', 'Cinque'].map(add),
    ])
    await connectModel()
    await openAssistant('pages')
    await ask('Crea i servizi')
    await acceptConsent()
    for (const title of [/Crea la pagina/, 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque']) {
      await screen.findByText(title, { selector: 'dialog *' })
      await confirm()
    }
    expect(await screen.findByText('Fine.', { selector: '.bro-assistant-assistant p' })).toBeTruthy()
  })

  it('applies two changes of one answer to the same page', async () => {
    simulateModel([{ calls: [
      { name: 'create_page', input: { title: 'Servizi', slug: 'servizi' } },
      { name: 'add_section', input: { slug: 'servizi', area: 'main', type: 'text', values: { body: 'Primo' } } },
      { name: 'add_section', input: { slug: 'servizi', area: 'main', type: 'text', values: { body: 'Secondo' } } },
    ] }])
    await connectModel()
    const { open } = await openAssistant('pages')
    await ask('Crea i servizi')
    await acceptConsent()
    for (const title of [/Crea la pagina/, /Primo/, /Secondo/]) {
      await screen.findByText(title, { selector: 'dialog *' })
      await confirm()
    }
    await screen.findByText('Fine.', { selector: '.bro-assistant-assistant p' })
    const { pages } = await open().execute('owner', 'site', { type: 'open' })
    expect(pages.find(({ slug }) => slug === 'servizi')!.document!.areas.main.map(({ body }) => body)).toEqual(['Primo', 'Secondo'])
    // The screen does not change by itself.
    expect(screen.getByRole('link', { name: /^Servizi/ })).toBeTruthy()
  })

  it('reads and keeps text that the browser could not save, and shows that the change is not saved either', async () => {
    const { requests } = simulateModel([
      { calls: [{ name: 'read_page', input: { slug: 'chi-siamo' } }] },
      { calls: [{ name: 'edit_section', input: { slug: 'chi-siamo', section: 'a', values: { body: 'Nuovo' } } }] },
    ])
    await connectModel()
    const { api } = await openAssistant()
    api.content = vi.fn().mockRejectedValue(new Error('Full'))
    fireEvent.change(screen.getByLabelText(/Titolo della pagina/), { target: { value: 'Noi' } })
    await screen.findByText('Modifiche non salvate')
    await ask('Migliora')
    await acceptConsent()
    await confirm()
    await screen.findByText(/non riuscito/)
    expect(JSON.stringify(requests[1].messages)).toContain('Noi')
    expect(JSON.stringify(requests[2].messages)).toContain('could not save')
    expect(screen.getByLabelText<HTMLInputElement>(/Titolo della pagina/).value).toBe('Noi')
    expect(screen.getByRole('button', { name: /Testo.*Nuovo/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Riprova' })).toBeTruthy()
  })

  it('makes a conflict, and does not replace unnoticed, when the page has changed on GitHub', async () => {
    simulateModel([{ calls: [{ name: 'edit_section', input: { slug: 'chi-siamo', section: 'a', values: { body: 'Nuovo' } } }] }])
    await connectModel()
    const { files: remote, open } = await openAssistant()
    remote[about] = page('Altri', [{ id: 'a', type: 'text', body: 'Vecchio' }])
    await ask('Migliora')
    await acceptConsent()
    await confirm()
    await screen.findByLabelText('1 da pubblicare')
    const { changes } = await open().execute('owner', 'site', { type: 'open' })
    expect(changes).toMatchObject([{ conflict: true }])
  })

  it('changes nothing if Bro starts to publish before the confirmation', async () => {
    simulateModel([{ calls: [{ name: 'edit_section', input: { slug: 'chi-siamo', section: 'a', values: { body: 'Nuovo' } } }] }])
    await connectModel()
    const { api } = await openAssistant('publishing')
    await ask('Migliora')
    await acceptConsent()
    await screen.findByRole('dialog')
    api.content = () => new Promise(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Aggiorna da GitHub' }))
    await confirm()
    expect(await screen.findByText(/non riuscito/)).toBeTruthy()
  })
})

describe('Panel of the assistant', () => {
  it('keeps the conversation when it is closed and when the screen changes', async () => {
    simulateModel([{ text: 'Risposta.' }])
    await connectModel()
    await openAssistant()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Assistente' }))
    expect(button().getAttribute('aria-expanded')).toBe('true')
    await ask('Ciao')
    await acceptConsent()
    await screen.findByText('Risposta.', { selector: '.bro-assistant-assistant p' })
    expect(screen.getByRole('button', { name: 'Controlla la pagina' })).toBeTruthy()
    await userEvent.click(screen.getByRole('link', { name: 'Menu' }))
    // The suggestions are about the open screen.
    expect(screen.queryByRole('button', { name: 'Controlla la pagina' })).toBeNull()
    expect(screen.getByText('Risposta.', { selector: '.bro-assistant-assistant p' })).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(button())
    expect(button().getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(button())
    expect(screen.getByText('Risposta.', { selector: '.bro-assistant-assistant p' })).toBeTruthy()
  })

  it('starts an empty conversation in another visit to a Site, with the same provider', async () => {
    simulateModel([{ text: 'Risposta.' }])
    await connectModel()
    await openAssistant()
    await ask('Ciao')
    await acceptConsent()
    await screen.findByText('Risposta.', { selector: '.bro-assistant-assistant p' })
    cleanup()
    await openAssistant()
    expect(screen.getByLabelText('La tua domanda')).toBeTruthy()
    expect(screen.queryByText('Risposta.')).toBeNull()
  })

  it('takes the place of the preview where there is no room for both', async () => {
    await openAssistant('pages/chi-siamo', 1200)
    expect(preview()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Mostra anteprima' }))
    expect(panel()).toBeNull()
    expect(preview()).toBeTruthy()

    await userEvent.click(button())
    expect(preview()).toBeNull()
    resizeWindow(1600)
    expect(panel()).toBeTruthy()
    expect(preview()).toBeTruthy()
  })

  it('does not leave a preview over the page when it is closed in a window made narrower', async () => {
    await openAssistant('pages/chi-siamo', 1200)
    await userEvent.click(screen.getByRole('button', { name: 'Mostra anteprima' }))
    await userEvent.click(button())
    resizeWindow(1199)
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(preview()).toBeNull()
    expect(document.activeElement).toBe(button())
  })

  it('names its exit differently from the one of Bro', async () => {
    simulateModel([])
    await connectModel('secret')
    await openAssistant()
    await userEvent.click(screen.getByRole('button', { name: 'Impostazioni' }))
    await userEvent.click(screen.getByRole('button', { name: 'Verifica' }))
    expect(await screen.findByText(/Puoi cancellarla in ogni momento con «Esci dall’assistente»/)).toBeTruthy()
    expect(document.body.textContent).not.toContain('«Esci»')
    await userEvent.click(screen.getByRole('button', { name: 'Esci dall’assistente' }))
    expect(settings.hasKey).toBe(false)
  })
})
