// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pagesWorkflow, projectCommands } from '../../activation/pagesWorkflow'
import { CmsError } from '../../cmsError'
import { page, workflowRun } from '../../test/fakeSite'
import type { PreviewClient } from '../../preview/previewClient'

const { renderPreview } = vi.hoisted(() => ({ renderPreview: vi.fn<PreviewClient['render']>() }))
vi.mock('../../preview/previewClient', () => ({ createPreviewClient: (): PreviewClient => ({ render: renderPreview, dispose() {} }) }))
// jsdom has no layout, so sizes never change.
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })

import { findVisualEditor, goBack, openContentArea as open, pasteText, publish, resizeWindow } from '../../test/openContentArea'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const about = 'bro/pages/chi-siamo.json'

describe('Site sections', () => {
  it('marks the current section and counts only what needs attention', async () => {
    open('pages/chi-siamo', { [about]: page('Chi siamo'), 'bro/navigation.json': '[{"name":"main","pageTree":[{"label":"","url":"/x/","children":[]}]}]' })
    const sections = within(await screen.findByRole('navigation', { name: 'Gestione del sito' }))
    expect(sections.getByRole('link', { current: 'page' }).textContent).toBe('Pagine')
    expect(sections.getByLabelText('1 da correggere')).toBeTruthy()
    expect(sections.queryByLabelText(/da pubblicare/)).toBeNull()

    fireEvent.change(screen.getByLabelText(/Titolo della pagina/), { target: { value: 'Noi' } })
    expect(await sections.findByLabelText('1 da pubblicare')).toBeTruthy()
  })
})

describe('Menu of the Site', () => {
  it('stays open in every section once the User asks for it, until it is reduced', async () => {
    open('pages', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Tieni aperto il menu' }))
    await userEvent.click(screen.getByRole('link', { name: 'Redirect' }))
    await userEvent.click(screen.getByRole('button', { name: 'Riduci il menu' }))

    expect(screen.getByRole('button', { name: 'Tieni aperto il menu' })).toBeTruthy()
  })

  it('has only icons with a tooltip on a telephone, also when it was kept open', async () => {
    open('pages', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Tieni aperto il menu' }))
    resizeWindow(400)

    expect(screen.queryByRole('button', { name: /il menu$/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Redirect' }).title).toBe('Redirect')
  })
})

describe('Page editing', () => {
  it('creates a Page from its title, adds a section, and publishes it', async () => {
    const { files } = open('')
    await userEvent.click(await screen.findByRole('button', { name: 'Nuova pagina' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Perché noi')
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi una sezione' }))
    await userEvent.selectOptions(screen.getByLabelText('Tipo di sezione'), 'Testo')
    pasteText(await findVisualEditor(/^Testo/), 'Ciao')
    await publish()

    expect(JSON.parse(files['bro/pages/perche-noi.json'])).toMatchObject({
      title: 'Perché noi', layout: 'standard', areas: { main: [{ type: 'text', body: 'Ciao' }] },
    })
  })

  it('shows only the form while a Page is created, and the list again when the User cancels', async () => {
    open('pages', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Nuova pagina' }))

    expect(screen.getByLabelText('Titolo')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /^Chi siamo/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
    expect(screen.getByRole('link', { name: /^Chi siamo/ })).toBeTruthy()
    expect(screen.queryByLabelText('Titolo')).toBeNull()
  })

  it('leads back to the list, not to the form, from a Page just created', async () => {
    open('pages')
    await userEvent.click(await screen.findByRole('button', { name: 'Nuova pagina' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Contatti')
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))
    await screen.findByLabelText(/Titolo della pagina/)
    await goBack()

    expect(await screen.findByRole('link', { name: /^Contatti/ })).toBeTruthy()
  })

  it('opens the form of a new Page from its own address, with the proposed position', async () => {
    open('pages/_new?sotto=servizi&nome=consulenza', { 'bro/pages/servizi/altro.json': page('Altro') })
    await userEvent.type(await screen.findByLabelText('Titolo'), 'Chi ti aiuta')

    expect(screen.getByText('La pagina sarà pubblicata in /servizi/consulenza/')).toBeTruthy()
    expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Pagine')
  })

  it('offers the types of section only when asked, and leads to the new section', async () => {
    open('pages/chi-siamo', { [about]: page('Chi siamo') })
    const add = () => screen.getByRole('button', { name: 'Aggiungi una sezione' })
    await screen.findByLabelText(/Titolo della pagina/)
    expect(screen.queryByLabelText('Tipo di sezione')).toBeNull()
    await userEvent.click(add())
    await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
    expect(document.activeElement).toBe(add())
    await userEvent.click(add())
    await userEvent.selectOptions(screen.getByLabelText('Tipo di sezione'), 'Testo')

    expect(screen.queryByLabelText('Tipo di sezione')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Testo/, expanded: true }))
  })

  it('explains that the address is used by a developer page', async () => {
    open('pages', { 'src/pages/contatti.astro': '' })
    await userEvent.click(await screen.findByRole('button', { name: 'Nuova pagina' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Contatti')
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))

    expect((await screen.findByRole('alert')).textContent).toContain('indirizzo')
  })

  it('marks a missing required value and prevents publishing', async () => {
    open('pages/chi-siamo', { [about]: page('Chi siamo', [{ id: 'a', type: 'text', body: 'x' }]) })
    await userEvent.click(await screen.findByRole('button', { name: /^Testo/, expanded: false }))
    const editor = await findVisualEditor(/^Testo/)
    fireEvent.keyDown(editor, { key: 'a', ctrlKey: true })
    fireEvent.keyDown(editor, { key: 'Backspace' })

    await waitFor(() => expect(editor.getAttribute('aria-invalid')).toBe('true'))
    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    expect((await screen.findByRole<HTMLButtonElement>('button', { name: /^Pubblica / })).disabled).toBe(true)
  })

  it('edits list items and preserves values that the definitions do not declare', async () => {
    const cards = { id: 'a', type: 'cards', theme: 'dark', items: [{ title: 'Uno', icon: 'star' }, { title: 'Due' }] }
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo', [cards, { id: 'b', type: 'old', value: 1 }]) })
    await userEvent.click(await screen.findByRole('button', { name: /^Schede/, expanded: false }))
    await userEvent.click(screen.getByRole('button', { name: 'Sposta giù: Schede 1' }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: old' }))
    await publish()

    expect(JSON.parse(files[about]).areas.main).toEqual([{ ...cards, items: [{ title: 'Due' }, { title: 'Uno', icon: 'star' }] }])
  })

  it('keeps text typed while an image is uploading', async () => {
    const { files, api } = open('pages/chi-siamo', { [about]: page('Chi siamo', [{ id: 'a', type: 'hero', title: 'Ciao' }]) })
    await userEvent.click(await screen.findByRole('button', { name: /^Testata/, expanded: false }))
    const { content } = api
    let finish = () => {}
    const uploading = new Promise<void>((resolve) => { finish = resolve })
    api.content = async (...args) => {
      if (args[2].type === 'add-image') await uploading
      return content(...args)
    }
    await userEvent.upload(screen.getByLabelText(/Carica un’immagine/), new File([new Uint8Array([1])], 'foto.png', { type: 'image/png' }))
    await userEvent.type(screen.getByRole('textbox', { name: /^Titolo ?\(/ }), ' a tutti')
    finish()
    await waitFor(() => expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Immagine' }).value).toBe('/images/foto.png'))
    await publish()

    expect(JSON.parse(files[about]).areas.main).toEqual([{ id: 'a', type: 'hero', title: 'Ciao a tutti', image: '/images/foto.png' }])
  })

  it('shows unconfirmed text when the Page is reopened and keeps it when saving fails', async () => {
    const { api } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    const title = await screen.findByLabelText<HTMLInputElement>(/Titolo della pagina/)
    const { content } = api
    let fail = (_reason: Error) => {}
    api.content = () => new Promise((_resolve, reject) => { fail = reject })
    fireEvent.change(title, { target: { value: 'Noi' } })
    expect(screen.getByText('Salvataggio...')).toBeTruthy()
    await userEvent.click(screen.getByRole('link', { name: /Tutte le pagine/ }))
    await userEvent.click(screen.getByRole('link', { name: /Chi siamo/ }))
    expect(screen.getByLabelText<HTMLInputElement>(/Titolo della pagina/).value).toBe('Noi')

    fail(new Error('storage'))
    expect(await screen.findByText('Modifiche non salvate')).toBeTruthy()
    api.content = content
    await userEvent.click(screen.getByRole('button', { name: 'Riprova' }))
    expect(await screen.findByText(/sono salvate in questo browser/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Pubblicazione.*1/ })).toBeTruthy()
  })

  it('reports a conflict when GitHub changes after a failed save and the User keeps typing', async () => {
    const { api, files } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    const title = await screen.findByLabelText(/Titolo della pagina/)
    const { content } = api
    api.content = async () => { throw new Error('storage') }
    fireEvent.change(title, { target: { value: 'Mio' } })
    await screen.findByText('Modifiche non salvate')
    api.content = content
    files[about] = page('Loro')
    await userEvent.click(screen.getByRole('link', { name: 'Pubblicazione' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aggiorna da GitHub' }))
    await userEvent.click(screen.getByRole('link', { name: 'Pagine' }))
    await userEvent.click(await screen.findByRole('link', { name: /Loro/ }))
    await userEvent.type(screen.getByLabelText(/Titolo della pagina/), '!')
    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))

    expect(await screen.findByText('Cambiato su GitHub')).toBeTruthy()
  })

  it('lets the User delete a list item that a developer wrote incorrectly', async () => {
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo', [{ id: 'a', type: 'cards', items: [null, { title: 'Uno' }] }]) })
    await userEvent.click(await screen.findByRole('button', { name: /^Schede/, expanded: false }))
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: Schede 1' }))
    await publish()

    expect(JSON.parse(files[about]).areas.main[0].items).toEqual([{ title: 'Uno' }])
  })

  it('recovers sections from an area that the only layout no longer has', async () => {
    const section = { id: 'a', type: 'text', body: 'x' }
    const { files } = open('pages/chi-siamo', { [about]: JSON.stringify({ title: 'Chi siamo', layout: 'standard', areas: { old: [section] } }) })
    await userEvent.click(await screen.findByRole('button', { name: /Sposta quelle sezioni/ }))
    await publish()

    expect(JSON.parse(files[about]).areas).toEqual({ main: [section] })
  })

  it('keeps keyboard focus on a list item that moves', async () => {
    const items = ['Uno', 'Due', 'Tre'].map((title) => ({ title }))
    open('pages/chi-siamo', { [about]: page('Chi siamo', [{ id: 'a', type: 'cards', items }]) })
    await userEvent.click(await screen.findByRole('button', { name: /^Schede/, expanded: false }))
    screen.getByRole('button', { name: 'Sposta giù: Schede 1' }).focus()
    await userEvent.keyboard('{Enter}{Enter}')

    expect(within(screen.getByRole('group', { name: 'Schede 3' })).getByDisplayValue('Uno')).toBeTruthy()
  })

  it('offers a section type declared by a developer', async () => {
    const definition = { layouts: [{ name: 'standard', label: 'Standard', areas: [{ name: 'main', label: 'Main' }] }],
      sections: [{ type: 'quote', label: 'Citazione', fields: [{ name: 'large', label: 'Grande', type: 'boolean', required: true }] }] }
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo'), 'bro/sections.json': JSON.stringify(definition) })
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi una sezione' }))
    await userEvent.selectOptions(screen.getByLabelText('Tipo di sezione'), 'Citazione')
    await publish()

    expect(JSON.parse(files[about]).areas.main).toMatchObject([{ type: 'quote', large: false }])
  })

  it('deletes a Page only after confirmation', async () => {
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.click(await screen.findByText('Indirizzo ed eliminazione'))
    await userEvent.click(screen.getByRole('button', { name: 'Elimina pagina' }))
    expect(confirm.mock.calls[0][0]).toContain('Chi siamo')
    expect(screen.getByRole('heading', { name: 'Chi siamo' })).toBeTruthy()

    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Elimina pagina' }))
    await screen.findByText(/Non ci sono ancora pagine/)
    await publish()
    expect(files[about]).toBeUndefined()
  })
})

describe('Page preview', () => {
  const isPreparing = () => screen.queryAllByRole('status').some(({ textContent }) => textContent === 'Preparazione dell’anteprima...')
  const frame = () => screen.findByTitle<HTMLIFrameElement>('Pagina in anteprima', {}, { timeout: 3000 })

  it('shows unpublished changes in an isolated frame and follows links to other Pages', async () => {
    renderPreview.mockImplementation(async ({ files, slug }) => ({
      html: `<h1>${JSON.parse(files[`bro/pages/${slug}.json`]).title}</h1>`, address: '/', usesTailwind: false, notices: [{ kind: 'module', name: 'Counter.jsx' }],
    }))
    open('pages/chi-siamo', { [about]: page('Chi siamo'), 'bro/pages/contatti.json': page('Contatti') })
    await userEvent.click(await screen.findByRole('button', { name: 'Mostra anteprima' }))
    expect(isPreparing()).toBe(true)
    fireEvent.change(screen.getByLabelText(/Titolo della pagina/), { target: { value: 'Bozza' } })

    expect((await frame()).getAttribute('sandbox')).toBe('allow-scripts')
    expect(isPreparing()).toBe(false)
    await waitFor(async () => expect((await frame()).srcdoc).toContain('<h1>Bozza</h1>'), { timeout: 3000 })
    expect(screen.getByText(/Counter\.jsx/)).toBeTruthy()

    const source = (await frame()).contentWindow
    fireEvent(window, new MessageEvent('message', { source, data: { type: 'bro-preview-link', href: '/contatti' } }))
    await waitFor(async () => expect((await frame()).srcdoc).toContain('<h1>Contatti</h1>'), { timeout: 3000 })
    fireEvent(window, new MessageEvent('message', { source, data: { type: 'bro-preview-link', href: '/altro/' } }))
    expect(await screen.findByText(/non è una pagina di Bro/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Torna alla pagina' }))
    expect(screen.queryByText(/non è una pagina di Bro/)).toBeNull()
    screen.getByRole('button', { name: 'Chiudi anteprima' }).focus()
    await userEvent.keyboard('{Escape}')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mostra anteprima' }))
    expect(screen.queryByTitle('Pagina in anteprima')).toBeNull()
  })

  it('explains a failure and recovers on retry', async () => {
    renderPreview.mockRejectedValueOnce(new CmsError('preview-failed', 'text.astro: broken'))
    renderPreview.mockResolvedValue({ html: '<p>ok</p>', address: '/', usesTailwind: false, notices: [] })
    open('pages/chi-siamo', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Mostra anteprima' }))
    expect((await screen.findByRole('alert')).textContent).toContain('text.astro: broken')
    expect(isPreparing()).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Riprova' }))
    expect(isPreparing()).toBe(true)
    expect(screen.queryByRole('alert')).toBeNull()

    expect((await frame()).srcdoc).toContain('ok')
  })

  describe('beside the editor', () => {
    const files = { [about]: page('Chi siamo') }
    const preview = () => screen.queryByRole('region', { name: 'Anteprima' })
    const button = (name: string) => screen.getByRole('button', { name })
    beforeEach(() => { renderPreview.mockResolvedValue({ html: '<p>ok</p>', address: '/', usesTailwind: false, notices: [] }) })

    it('is already open in a wide window, without taking the focus', async () => {
      open('pages/chi-siamo', files, 1200)
      await screen.findByLabelText(/Titolo della pagina/)

      expect(preview()).toBeTruthy()
      expect(document.activeElement).toBe(document.body)
    })

    it('stays closed after the User closes it and continues to edit', async () => {
      open('pages/chi-siamo', files, 1200)
      const title = await screen.findByLabelText(/Titolo della pagina/)
      await userEvent.click(button('Chiudi anteprima'))
      await userEvent.type(title, '!')
      await screen.findByLabelText('1 da pubblicare')

      expect(preview()).toBeNull()
    })

    it('stays closed, without taking the focus, when the User follows a translation', async () => {
      const translated = (title: string) => JSON.stringify({ ...JSON.parse(page(title)), translationGroup: 'g' })
      open('pages/chi-siamo', {
        'bro/config.json': '{"version":"1.0.0","websiteName":"Site","framework":"astro","languages":{"default":"it","others":["en"]}}',
        [about]: translated('Chi siamo'), 'bro/pages/en/about.json': translated('About'),
      }, 1200)
      await userEvent.click(await screen.findByRole('button', { name: 'Chiudi anteprima' }))
      expect(document.activeElement).toBe(button('Mostra anteprima'))
      await userEvent.click(screen.getByRole('link', { name: 'About' }))
      await screen.findByDisplayValue('About')

      expect(preview()).toBeNull()
      expect(document.activeElement).not.toBe(button('Mostra anteprima'))
    })

    it('follows the width of the window until the User chooses', async () => {
      open('pages/chi-siamo', files, 1199)
      await screen.findByLabelText(/Titolo della pagina/)
      expect(preview()).toBeNull()
      resizeWindow(1200)
      // The editor starts to follow the window just after it appears.
      await waitFor(() => expect(preview()).toBeTruthy())
      resizeWindow(1199)
      expect(preview()).toBeNull()

      await userEvent.click(button('Mostra anteprima'))
      expect(document.activeElement).toBe(button('Chiudi anteprima'))
      resizeWindow(1200)
      resizeWindow(1199)
      expect(preview()).toBeTruthy()
    })

    it('changes the width of the Page with the device chosen by name', async () => {
      open('pages/chi-siamo', files, 1200)
      const width = async () => (await frame()).parentElement!.style.width
      expect(await width()).toBe('1280px')
      expect(button('Computer').getAttribute('aria-pressed')).toBe('true')
      await userEvent.click(button('Telefono'))

      expect(await width()).toBe('390px')
      expect(button('Telefono').getAttribute('aria-pressed')).toBe('true')
      expect(button('Computer').getAttribute('aria-pressed')).toBe('false')
    })
  })
})

describe('Buttons', () => {
  const cards = { id: 'a', type: 'cards', items: [{ title: 'Uno' }] }
  const text = { id: 'b', type: 'text', body: 'x' }
  const files = {
    [about]: page('Chi siamo', [cards, text]), 'bro/pages/chi-siamo/storia.json': page('Storia'),
    'bro/navigation.json': '[{"name":"main","pageTree":[{"label":"A","url":"/a/","children":[{"label":"B","url":"/b/","children":[]}]}]}]',
  }

  it.each([
    ['the list of Pages', 'pages', 'Nuova pagina'],
    ['the form of a new Page', 'pages/_new', 'Crea pagina'],
    ['the editor of a Page', 'pages/chi-siamo', 'Elimina pagina'],
    ['the menu editor', 'menus', 'Aggiungi voce'],
  ])('of %s have an icon and a name, also shown by the pointer when there is no text', async (_screen, path, expected) => {
    renderPreview.mockResolvedValue({ html: '<p>ok</p>', address: '/', usesTailwind: false, notices: [] })
    open(path, files, 1200)
    await screen.findByRole('button', { name: expected, hidden: true })
    for (const closed of screen.queryAllByRole('button', { name: /^(Schede|Testo)/, expanded: false })) await userEvent.click(closed)
    if (path === 'pages/chi-siamo') expect(screen.getAllByRole('button', { name: 'Grassetto' })).toHaveLength(2)
    const buttons = screen.getAllByRole('button', { hidden: true })

    expect(buttons.filter((button) => !button.querySelector('svg'))).toEqual([])
    expect(screen.getAllByRole('button', { name: /\S/, hidden: true })).toEqual(buttons)
    expect(buttons.filter((button) => !button.textContent && !button.title)).toEqual([])
  })
})

describe('Page tree', () => {
  const file = (slug: string) => `bro/pages/${slug}.json`
  const section = { [file('servizi')]: page('Servizi'), [file('servizi/consulenza')]: page('Consulenza') }
  const openSettings = async () => userEvent.click(await screen.findByText('Indirizzo ed eliminazione'))

  it('creates a subpage from its parent and publishes it', async () => {
    const { files } = open('pages', section)
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi sottopagina a Consulenza' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Fiscale')
    expect(screen.getByText('La pagina sarà pubblicata in /servizi/consulenza/fiscale/')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))
    expect((await screen.findByLabelText<HTMLInputElement>(/Titolo della pagina/)).value).toBe('Fiscale')
    await publish()

    expect(files[file('servizi/consulenza/fiscale')]).toContain('Fiscale')
  })

  it('hides a branch until the User opens it again, also after visiting another section', async () => {
    open('pages', section)
    await userEvent.click(await screen.findByRole('button', { name: 'Sottopagine di Servizi', expanded: true }))
    await userEvent.click(screen.getByRole('link', { name: 'Menu' }))
    await userEvent.click(screen.getByRole('link', { name: 'Pagine' }))
    expect(screen.queryByRole('link', { name: /Consulenza/ })).toBeNull()
    expect(screen.getByText('1 sottopagina')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Sottopagine di Servizi', expanded: false }))
    expect(screen.getByRole('link', { name: /Consulenza/ })).toBeTruthy()
  })

  it('offers to create the Page of a segment, unless the site code has one', async () => {
    open('pages', { [file('notizie/evento')]: page('Evento'), [file('blog/uno')]: page('Uno'), 'src/pages/blog.astro': '' })
    await userEvent.click(await screen.findByRole('button', { name: 'Crea pagina /notizie/' }))
    expect(screen.queryByRole('button', { name: 'Crea pagina /blog/' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Titolo'), 'Ultime novità')
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))

    expect(await screen.findByText('/notizie/')).toBeTruthy()
  })

  it('moves a section below another Page after confirmation', async () => {
    const { files } = open('pages/servizi', { ...section, [file('azienda')]: page('Azienda'), 'src/pages/index.astro': '', 'src/pages/servizi/listino.astro': '' })
    await openSettings()
    const parents = within(screen.getByLabelText('Sotto')).getAllByRole('option').map(({ textContent }) => textContent)
    expect(parents).toEqual(['Nessuna pagina: primo livello', 'Azienda (/azienda/)'])
    await userEvent.selectOptions(screen.getByLabelText('Sotto'), 'Azienda (/azienda/)')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Cambia indirizzo' }))
    expect(confirm.mock.calls[0][0]).toMatch(/1 sottopagina[^]*\/servizi\/listino\//)
    expect(screen.queryByText('/azienda/servizi/')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Cambia indirizzo' }))
    expect(await screen.findByText('/azienda/servizi/')).toBeTruthy()
    await publish()
    expect(Object.keys(files)).toEqual(expect.arrayContaining([file('azienda/servizi'), file('azienda/servizi/consulenza')]))
  })

  it('says before a deletion that subpages stay', async () => {
    open('pages/servizi', section)
    await openSettings()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Elimina pagina' }))

    expect(confirm.mock.calls[0][0]).toContain('Resta al suo indirizzo 1 sottopagina')
    expect(await screen.findByRole('link', { name: /Consulenza/ })).toBeTruthy()
  })

  it('asks before replacing adapter files changed by a developer', async () => {
    const { commits, files } = open('pages', { ...{ [about]: page('Chi siamo') }, 'bro/astro/content.ts': 'custom' })
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi sottopagina a Chi siamo' }))
    await userEvent.type(screen.getByLabelText('Titolo'), 'Storia')
    await userEvent.click(screen.getByRole('button', { name: 'Crea pagina' }))
    await screen.findByLabelText(/Titolo della pagina/)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    expect(screen.getByText(/aggiornerà nel sito i propri file: bro\/astro\/content\.ts/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: /^Pubblica / }))
    expect(confirm.mock.calls[0][0]).toContain('bro/astro/content.ts')
    expect(commits).toEqual([])

    await publish()
    expect(files['bro/astro/content.ts']).not.toBe('custom')
  })
})

describe('Redirects', () => {
  const redirectsFile = 'bro/redirects.json'
  const row = (name: string) => within(screen.getByRole('group', { name }))

  it('are created, changed, and deleted by hand', async () => {
    const { files } = open('redirects', { [about]: page('Chi siamo'), [redirectsFile]: '[{"from":"/b/","url":"/x/","note":1},{"from":"/c/","url":"/x/"}]' })
    const form = within(await screen.findByRole('form', { name: 'Nuovo redirect' }))
    await userEvent.type(form.getByLabelText('Vecchio indirizzo'), '/listino.html')
    await userEvent.selectOptions(form.getByLabelText('Destinazione'), 'Chi siamo')
    await userEvent.click(form.getByRole('button', { name: 'Aggiungi redirect' }))
    expect(document.activeElement).toBe(form.getByLabelText('Vecchio indirizzo'))
    await userEvent.selectOptions(row('/b/').getByLabelText('Destinazione'), 'Chi siamo')
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: /c/' }))
    await publish()

    expect(JSON.parse(files[redirectsFile])).toEqual([{ from: '/b/', slug: 'chi-siamo', note: 1 }, { from: '/listino.html', slug: 'chi-siamo' }])
  })

  it('are not added when invalid, and the reason is shown', async () => {
    open('redirects')
    const form = within(await screen.findByRole('form', { name: 'Nuovo redirect' }))
    await userEvent.type(form.getByLabelText('Vecchio indirizzo'), 'listino')
    await userEvent.click(form.getByRole('button', { name: 'Aggiungi redirect' }))

    expect(form.getByRole('alert').textContent).toMatch(/deve iniziare con \/.*Scegli una pagina/)
    expect(screen.getByText('Non ci sono ancora redirect.')).toBeTruthy()
  })

  it('asks for the part that follows the Site address when an old address is invalid', async () => {
    open('redirects')
    const form = within(await screen.findByRole('form', { name: 'Nuovo redirect' }))
    await userEvent.type(form.getByLabelText('Vecchio indirizzo'), 'pagina')
    await userEvent.click(form.getByRole('button', { name: 'Aggiungi redirect' }))

    expect(form.getByRole('alert').textContent).toContain('la parte che segue l’indirizzo del sito')
  })

  it('show which ones to correct and which ones a page makes inactive', async () => {
    open('redirects', { [about]: page('Chi siamo'), [redirectsFile]: '[{"from":"/chi-siamo/","url":"/x/"},{"from":"/a/","slug":"assente"}]' })

    expect(await screen.findByLabelText('1 da correggere')).toBeTruthy()
    expect(row('/chi-siamo/').getByText(/^Non attivo/)).toBeTruthy()
    expect(row('/a/').getByText(/^Scegli una pagina/)).toBeTruthy()
    expect(row('/a/').getByLabelText('Destinazione').getAttribute('aria-invalid')).toBe('true')
    expect(row('/chi-siamo/').getByLabelText('Destinazione').getAttribute('aria-invalid')).toBe('false')
  })

  it('must be saved before a Page moves or is discarded, so that a retry does not undo it', async () => {
    const { api } = open('pages/chi-siamo', { [about]: page('Chi siamo'), [redirectsFile]: '[{"from":"/a/","slug":"chi-siamo"}]' })
    fireEvent.change(await screen.findByLabelText(/Titolo della pagina/), { target: { value: 'Noi' } })
    await screen.findByLabelText('1 da pubblicare')
    api.content = async () => { throw new Error('storage') }
    await userEvent.click(screen.getByRole('link', { name: 'Redirect' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: /a/' }))
    await screen.findByText('Modifiche non salvate')

    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Scarta: Noi' }).disabled).toBe(true)
    await userEvent.click(screen.getByRole('link', { name: 'Noi' }))
    await userEvent.click(screen.getByText('Indirizzo ed eliminazione'))
    await userEvent.type(screen.getByLabelText(/^Indirizzo/), '-2')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Cambia indirizzo' }).disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Elimina pagina' }).disabled).toBe(true)
  })

  it('explain that a technician must correct an unreadable file', async () => {
    open('redirects', { [redirectsFile]: '{' })

    expect((await screen.findByRole('alert')).textContent).toContain(redirectsFile)
  })

  it('follow a Page that moves, name the files added to the site, and are counted before the Page is deleted', async () => {
    open('pages/chi-siamo', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByText('Indirizzo ed eliminazione'))
    const address = screen.getByLabelText(/^Indirizzo/)
    await userEvent.clear(address)
    await userEvent.type(address, 'azienda')
    await userEvent.click(screen.getByRole('button', { name: 'Cambia indirizzo' }))
    expect(await screen.findByText(/il vecchio indirizzo \/chi-siamo\/ porterà a questa pagina/)).toBeTruthy()

    await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
    expect(await screen.findByText(/src\/pages\/\[\.\.\.zBroRedirect\]\.astro/)).toBeTruthy()

    await userEvent.click(screen.getByRole('link', { name: 'Chi siamo' }))
    await userEvent.click(await screen.findByText('Indirizzo ed eliminazione'))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'Elimina pagina' }))
    expect(confirm.mock.calls[0][0]).toContain('1 redirect')
  })
})

describe('Menu editing', () => {
  it('creates the main menu with a nested Page item', async () => {
    const { files } = open('menus', { [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Crea il menu principale' }))
    const add = screen.getByRole('button', { name: 'Aggiungi voce' })
    await userEvent.click(add)
    await userEvent.type(screen.getByLabelText('Testo della voce'), 'Azienda')
    await userEvent.type(screen.getByLabelText('Indirizzo'), '/azienda/')
    await userEvent.click(add)
    const second = within(screen.getByRole('group', { name: 'voce senza nome' }))
    expect(second.getByText(/Indica il testo/)).toBeTruthy()
    await userEvent.selectOptions(second.getByLabelText('Destinazione'), 'Chi siamo')
    await userEvent.click(screen.getByRole('button', { name: 'Metti sotto la voce precedente: Chi siamo' }))
    await publish()

    expect(JSON.parse(files['bro/navigation.json'])).toEqual([{ name: 'main', pageTree: [
      { label: 'Azienda', url: '/azienda/', children: [{ label: 'Chi siamo', slug: 'chi-siamo', children: [] }] },
    ] }])
  })

  const item = (label: string, children: object[] = []) => ({ label, url: '/x/', children })
  const withMenu = (...pageTree: object[]) => ({ 'bro/navigation.json': JSON.stringify([{ name: 'main', pageTree }]) })

  it('moves an item with the keyboard, keeping focus and announcing the new position', async () => {
    open('menus', withMenu(item('A', [item('B')]), item('C')))
    await userEvent.click(await screen.findByRole('button', { name: 'Voci sotto A', expanded: true }))
    expect(screen.queryByRole('group', { name: 'B' })).toBeNull()
    screen.getByRole('button', { name: 'Metti sotto la voce precedente: C' }).focus()
    await userEvent.keyboard('{Enter}')

    expect(screen.getByText('“C” ora è la voce 2 di 2 sotto “A”.').getAttribute('role')).toBe('status')
    // The branch opens to show the item.
    expect(screen.getByRole('group', { name: 'C' }).contains(document.activeElement)).toBe(true)
  })

  it('keeps a branch closed when its item moves', async () => {
    open('menus', withMenu(item('A', [item('B')]), item('C')))
    await userEvent.click(await screen.findByRole('button', { name: 'Voci sotto A' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sposta giù: A' }))

    expect(screen.getByRole('button', { name: 'Voci sotto A', expanded: false })).toBeTruthy()
  })

  it('adds an item below another one', async () => {
    const { files } = open('menus', withMenu(item('A'), item('C')))
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi voce sotto: A' }))
    const added = within(screen.getByRole('group', { name: 'voce senza nome' }))
    await userEvent.type(added.getByLabelText('Indirizzo'), '/b/')
    await userEvent.type(added.getByLabelText('Testo della voce'), 'B')
    await publish()

    expect(JSON.parse(files['bro/navigation.json'])[0].pageTree).toEqual([item('A', [{ label: 'B', url: '/b/', children: [] }]), item('C')])
  })

  it('keeps keyboard focus next to an item that is added or deleted', async () => {
    open('menus', withMenu(item('A'), item('B')))
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi voce sotto: B' }))
    expect(document.activeElement).toBe(within(screen.getByRole('group', { name: 'voce senza nome' })).getByLabelText('Testo della voce'))
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: B' }))
    expect(screen.getByText(/^“B” è stata eliminata/).getAttribute('role')).toBe('status')
    expect(screen.getByRole('group', { name: 'A' }).contains(document.activeElement)).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Elimina: A' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Aggiungi voce' }))
    await userEvent.keyboard('{Enter}')
    expect(document.activeElement).toBe(screen.getByLabelText('Testo della voce'))
  })

  it('returns keyboard focus to the button when the choice of Pages closes', async () => {
    open('menus', { ...withMenu(item('A')), [about]: page('Chi siamo') })
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi pagine' }))
    await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Aggiungi pagine' }))
  })

  it('adds a section of Pages without the excluded one', async () => {
    const { files } = open('menus', {
      ...withMenu({ label: 'S', slug: 'a', children: [] }), 'bro/pages/a.json': page('A'), 'bro/pages/a/b.json': page('B'), 'bro/pages/a/b/c.json': page('C'),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Aggiungi pagine' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /^A .*già nel menu/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /^B / }))
    await userEvent.click(screen.getByRole('button', { name: 'Aggiungi 2 pagine' }))
    await publish()

    expect(JSON.parse(files['bro/navigation.json'])[0].pageTree[1]).toEqual({ label: 'A', slug: 'a', children: [{ label: 'C', slug: 'a/b/c', children: [] }] })
  })
})

describe('Publishing', () => {
  async function editTitle(title: string) {
    fireEvent.change(await screen.findByLabelText(/Titolo della pagina/), { target: { value: title } })
    await userEvent.click(await screen.findByRole('link', { name: /Pubblicazione.*1/ }))
  }

  it('asks which version to keep when the Page changed on GitHub', async () => {
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    await editTitle('Mio')
    files[about] = page('Loro')
    await userEvent.click(screen.getByRole('button', { name: /^Pubblica / }))
    await userEvent.click(await screen.findByRole('button', { name: 'Tieni la mia versione' }))
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: /^Pubblica / }).disabled).toBe(false))
    await userEvent.click(screen.getByRole('button', { name: /^Pubblica / }))

    await screen.findByText('Non ci sono modifiche da pubblicare.')
    expect(JSON.parse(files[about]).title).toBe('Mio')
  })

  it('takes the GitHub version when the User chooses it', async () => {
    const { files } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    await editTitle('Mio')
    files[about] = page('Loro')
    await userEvent.click(screen.getByRole('button', { name: 'Aggiorna da GitHub' }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(await screen.findByRole('button', { name: /^Usa la versione di GitHub/ }))
    await screen.findByText('Non ci sono modifiche da pubblicare.')
    await userEvent.click(screen.getByRole('link', { name: 'Pagine' }))

    expect(screen.getByRole('link', { name: /Loro/ })).toBeTruthy()
  })

  it('waits for the workflow after publishing, even when the User leaves and returns', async () => {
    const { runs } = open('pages/chi-siamo', { [about]: page('Chi siamo') })
    expect(runs).toEqual([])
    await editTitle('Mio')
    expect(await screen.findByText(/non risulta alcuna pubblicazione/)).toBeTruthy()
    await publish()
    expect(await screen.findByText(/In attesa/)).toBeTruthy()
    await userEvent.click(screen.getByRole('link', { name: 'Menu' }))
    await userEvent.click(screen.getByRole('link', { name: 'Pubblicazione' }))

    expect(await screen.findByText(/In attesa/)).toBeTruthy()
  })

  it('discards a change after confirmation', async () => {
    open('pages/chi-siamo', { [about]: page('Chi siamo') })
    await editTitle('Mio')
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Scarta: Mio' }))

    expect(await screen.findByText('Non ci sono modifiche da pubblicare.')).toBeTruthy()
    await userEvent.click(screen.getByRole('link', { name: 'Pagine' }))
    expect(screen.getByRole('link', { name: /Chi siamo/ })).toBeTruthy()
  })

  it('shows that GitHub is being read until the refresh ends', async () => {
    open('publishing')
    const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Aggiorna da GitHub' })
    fireEvent.click(button)
    expect(button.textContent).toBe('Aggiornamento...')

    await waitFor(() => expect(button.textContent).toBe('Aggiorna da GitHub'))
    expect(button.disabled).toBe(false)
  })

  it('reports a failed deployment and restarts it', async () => {
    const { runs } = open('pages')
    runs.push(workflowRun('failed'))
    await userEvent.click(await screen.findByRole('link', { name: 'Pubblicazione' }))
    expect(await screen.findByText(/non è riuscita/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Dettagli su GitHub' }).getAttribute('href')).toBe('https://github.com/run')

    const restart = screen.getByRole<HTMLButtonElement>('button', { name: 'Riprova la pubblicazione' })
    fireEvent.click(restart)
    expect(restart.disabled).toBe(true)
    expect(await screen.findByText(/In attesa/)).toBeTruthy()
  })
})

describe('Deployment that cannot be followed', () => {
  const isAnimated = (text: RegExp) => screen.getByText(text).querySelector('svg') !== null
  afterEach(() => { vi.useRealTimers() })

  it('recovers when a restart fails and the next one succeeds', async () => {
    const { api, runs } = open('publishing')
    runs.push(workflowRun('failed'))
    vi.spyOn(api, 'restartDeployment').mockRejectedValueOnce(new CmsError('unavailable'))
    await userEvent.click(await screen.findByRole('button', { name: 'Riprova la pubblicazione' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    await userEvent.click(await screen.findByRole('button', { name: 'Riprova la pubblicazione' }))

    await screen.findByText(/In attesa/)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(isAnimated(/In attesa/)).toBe(true)
  })

  it('stops the animation when the status of a running deployment cannot be read', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const { api, runs } = open('publishing')
    runs.push(workflowRun('running'))
    await screen.findByText(/Pubblicazione in corso/)
    expect(isAnimated(/Pubblicazione in corso/)).toBe(true)

    vi.spyOn(api, 'readDeployment').mockRejectedValueOnce(new CmsError('unavailable'))
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(isAnimated(/Pubblicazione in corso/)).toBe(false)
  })
})

describe('Destination of the Site', () => {
  const workflow = { '.github/workflows/bro-deploy.yml': pagesWorkflow('main', projectCommands(new Set(), null)) }
  const deployment = { kind: 'ftp', protocol: 'ftps', server: 'ftp.example.com', port: 21, directory: '/www/', siteUrl: 'https://example.com/' }
  const onFtp = { ...workflow, 'bro/config.json': JSON.stringify({ version: '1.0.0', websiteName: 'Site', framework: 'astro', deployment }) }

  async function fill(values: Record<string, string>) {
    await userEvent.click(await screen.findByRole('button', { name: 'Cambia destinazione' }))
    await userEvent.selectOptions(screen.getByLabelText('Pubblica su'), 'Server FTP')
    for (const [label, value] of Object.entries(values)) fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } })
  }
  const saveButton = () => screen.getByRole('button', { name: 'Salva destinazione' })
  const complete = { Server: 'ftp.example.com', 'Cartella sul server': 'www', 'Indirizzo del sito': 'https://example.com', 'Nome utente': 'user', Password: 'secret' }

  it('changes to an FTP server after a confirmation that names it', async () => {
    const { files, state } = open('publishing', workflow)
    await fill(complete)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(saveButton())

    expect(await screen.findByText(/^Destinazione salvata/)).toBeTruthy()
    expect(confirm.mock.calls[0][0]).toContain('ftp.example.com, nella cartella /www/')
    expect(JSON.parse(files['bro/config.json']).deployment).toEqual(deployment)
    expect(state.secrets).toEqual({ BRO_FTP_SERVER: 'ftp.example.com', BRO_FTP_USERNAME: 'user', BRO_FTP_PASSWORD: 'secret' })
  })

  it('marks wrong values and saves nothing', async () => {
    const { commits } = open('publishing', workflow)
    await fill({ ...complete, Server: 'ftp://ftp.example.com', Password: '' })
    const confirm = vi.spyOn(window, 'confirm')
    await userEvent.click(saveButton())

    expect(screen.getByLabelText(/^Server/).getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Indica nome utente e password.')).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/^Server/)))
    expect(confirm).not.toHaveBeenCalled()
    expect(commits).toEqual([])
  })

  it('explains how to continue when the token cannot save the credentials', async () => {
    const { commits, state } = open('publishing', workflow)
    state.secrets = null
    await fill(complete)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(saveButton())
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Ho creato i due secret su GitHub' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Salva destinazione' }))

    expect(await screen.findByText(/^Destinazione salvata/)).toBeTruthy()
    expect(commits).toHaveLength(1)
  })

  it('asks to replace a workflow that a developer changed while the page was open', async () => {
    const { files, commits } = open('publishing', workflow)
    await fill(complete)
    files['.github/workflows/bro-deploy.yml'] = 'custom'
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const button = saveButton()
    fireEvent.click(button)
    expect(button.textContent).toBe('Salvataggio...')
    expect(await screen.findByText(/bisogna confermare che va sostituito/)).toBeTruthy()
    expect(commits).toEqual([])
    await userEvent.click(await screen.findByRole('button', { name: 'Salva destinazione' }))

    expect(await screen.findByText(/^Destinazione salvata/)).toBeTruthy()
    expect(confirm.mock.calls[1][0]).toContain('Un tecnico ha modificato il file')
  })

  it('leads from a failed FTP deployment to its settings', async () => {
    const { runs } = open('publishing', onFtp)
    runs.push(workflowRun('failed'))
    await userEvent.click(await screen.findByRole('button', { name: 'Controlla la destinazione' }))

    expect(screen.getByLabelText<HTMLInputElement>('Server').value).toBe('ftp.example.com')
    expect(screen.queryByText(/Prima pubblicazione/)).toBeNull()
  })
})
