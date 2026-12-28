// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from '../../test/fakeSite'
import { findVisualEditor, openContentArea, pasteText, publish } from '../../test/openContentArea'

// jsdom has no layout, so sizes never change.
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
const { load } = vi.hoisted(() => ({ load: { isBroken: false } }))
vi.mock('../../richText/textEditor', async (original) => {
  const module = await original<typeof import('../../richText/textEditor')>()
  return { ...module, createConverter: () => (load.isBroken ? Promise.reject(new Error('Offline')) : module.createConverter()) }
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); load.isBroken = false })

const path = 'bro/pages/chi-siamo.json'
const name = /^Testo/
const button = (label: string) => screen.getByRole('button', { name: label })
const select = (label: string) => userEvent.click(button(label))
const selectAll = (element: HTMLElement) => fireEvent.keyDown(element, { key: 'a', ctrlKey: true })
const markdownField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name })

/** Opens the only section of a Page, with this text. */
async function openText(body: string) {
  const site = openContentArea('pages/chi-siamo', { [path]: page('Chi siamo', [{ id: '1', type: 'text', body }]), 'bro/pages/contatti.json': page('Contatti') })
  await userEvent.click(await screen.findByRole('button', { name }))
  return { ...site, published: async () => { await publish(); return JSON.parse(site.files[path]).areas.main[0].body } }
}

// First in the file: once loaded, the editor stays in memory.
it('can write in Markdown when the visual editor cannot be loaded, and tries again with the next text', async () => {
  load.isBroken = true
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await openText('ciao')
  expect(await screen.findByText(/non è disponibile/)).toBeTruthy()
  await userEvent.type(markdownField(), ' **a tutti**')
  expect(markdownField().value).toBe('ciao **a tutti**')

  load.isBroken = false
  await userEvent.click(screen.getByRole('button', { name, expanded: true }))
  await userEvent.click(screen.getByRole('button', { name, expanded: false }))
  await findVisualEditor(name)
})

describe('visual editing', () => {
  it('shows the formats without symbols, and changes nothing until the User writes', async () => {
    await openText('Un **testo**\n\n* voce')
    const editor = await findVisualEditor(name)

    expect(editor.textContent).toBe('Un testovoce')
    expect(within(editor).getByText('testo').tagName).toBe('STRONG')
    await select('Markdown')
    expect(markdownField().value).toBe('Un **testo**\n\n* voce')
    await select('Markdown')
    await findVisualEditor(name)
    expect(screen.queryByLabelText(/da pubblicare/)).toBeNull()
  })

  it.each([
    ['Grassetto', '**ciao**'], ['Corsivo', '*ciao*'], ['Titolo', '## ciao'], ['Sottotitolo', '### ciao'],
    ['Elenco', '- ciao'], ['Elenco numerato', '1. ciao'], ['Citazione', '> ciao'],
  ])('applies "%s" to the selected text, and undoes it', async (label, markdown) => {
    const { published } = await openText('ciao')
    selectAll(await findVisualEditor(name))
    await select(label)
    await select('Annulla')
    await select('Ripeti')

    expect(await published()).toBe(markdown)
  })

  it('shows the active format and removes it with the same button', async () => {
    const { published } = await openText('## Titolo **forte**')
    selectAll(await findVisualEditor(name))
    expect(button('Grassetto').getAttribute('aria-pressed')).toBe('true')
    await select('Grassetto')
    expect(button('Grassetto').getAttribute('aria-pressed')).toBe('false')

    expect(await published()).toBe('## Titolo forte')
  })

  it('marks the field as wrong when a required text is deleted', async () => {
    await openText('ciao')
    const editor = await findVisualEditor(name)
    selectAll(editor)
    fireEvent.keyDown(editor, { key: 'Backspace' })

    await waitFor(() => expect(editor.getAttribute('aria-invalid')).toBe('true'))
    expect(document.getElementById(editor.getAttribute('aria-describedby')!)?.textContent).toBeTruthy()
  })

  it('moves through the buttons with the arrow keys, with one stop of Tab', async () => {
    await openText('ciao')
    await findVisualEditor(name)
    const buttons = within(screen.getByRole('toolbar')).getAllByRole<HTMLButtonElement>('button')
    buttons[0].focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(document.activeElement).toBe(button('Titolo'))
    await userEvent.keyboard('{Home}{ArrowLeft}')

    expect(document.activeElement).toBe(button('Markdown'))
    expect(buttons.filter(({ tabIndex }) => tabIndex === 0)).toEqual([button('Markdown')])
  })

  it('offers in a list only the buttons that work there', async () => {
    const { published } = await openText('- zero\n- uno')
    await findVisualEditor(name)
    // At the first point, which has none before it.
    expect(button('Aumenta rientro').getAttribute('aria-disabled')).toBe('true')
    expect(button('Riduci rientro').getAttribute('aria-disabled')).toBeNull()
    expect(button('Titolo').getAttribute('aria-disabled')).toBe('true')
    await select('Titolo')
    selectAll(await findVisualEditor(name))
    await select('Elenco')
    expect(button('Titolo').getAttribute('aria-disabled')).toBeNull()

    expect(await published()).toBe('zero\n\nuno')
  })

  it('leaves the editor with Tab, also from a list', async () => {
    await openText('- uno\n- due')

    expect(fireEvent.keyDown(await findVisualEditor(name), { key: 'Tab' })).toBe(true)
  })
})

describe('links', () => {
  it('gives an address to the selected text, then changes it and removes it', async () => {
    await openText('scrivici')
    selectAll(await findVisualEditor(name))
    await select('Collegamento')
    await userEvent.type(screen.getByLabelText('Indirizzo del collegamento'), '/x/{Enter}')
    await select('Collegamento')
    const address = screen.getByLabelText<HTMLInputElement>('Indirizzo del collegamento')
    expect(address.value).toBe('/x/')
    await userEvent.clear(address)
    await userEvent.type(address, '/contatti/')
    await select('Applica')
    await select('Markdown')
    expect(markdownField().value).toBe('[scrivici](/contatti/)')

    await select('Markdown')
    selectAll(await findVisualEditor(name))
    await select('Collegamento')
    await select('Togli collegamento')
    await select('Markdown')
    expect(markdownField().value).toBe('scrivici')
  })

  it.each([['the title of a Page', '/contatti/', '[Contatti](/contatti/)'], ['the address of another site', 'https://e.it', '<https://e.it>']])('writes %s when nothing is selected', async (_name, address, markdown) => {
    const { published } = await openText('')
    await findVisualEditor(name)
    await select('Collegamento')
    await userEvent.type(screen.getByLabelText('Indirizzo del collegamento'), `${address}{Enter}`)

    expect(await published()).toBe(markdown)
  })

  it('refuses an address that runs code, and changes nothing when the User closes the row', async () => {
    await openText('ciao')
    selectAll(await findVisualEditor(name))
    await select('Collegamento')
    await userEvent.type(screen.getByLabelText('Indirizzo del collegamento'), 'javascript:alert(1){Enter}')
    expect(screen.getByRole('alert').textContent).toContain('indirizzo valido')
    await userEvent.keyboard('{Escape}')

    expect(screen.queryByLabelText('Indirizzo del collegamento')).toBeNull()
    expect(screen.queryByLabelText(/da pubblicare/)).toBeNull()
  })
})

describe('Markdown mode', () => {
  it('is the only one for a text with HTML, and explains why', async () => {
    await openText('<div id="orari">ciao</div>')

    expect(await screen.findByText(/HTML/)).toBeTruthy()
    expect(markdownField().value).toBe('<div id="orari">ciao</div>')
    expect(markdownField().readOnly).toBe(false)
    expect(screen.queryByRole('button', { name: 'Markdown' })).toBeNull()
  })

  it('does not offer the visual editor after HTML has been written', async () => {
    await openText('uno')
    await findVisualEditor(name)
    await select('Markdown')
    await userEvent.type(markdownField(), ' <i>due</i>')

    expect(await screen.findByText(/HTML/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Markdown' })).toBeNull()
  })

  it('takes what was written to the visual editor and back', async () => {
    const { published } = await openText('uno')
    await findVisualEditor(name)
    await select('Markdown')
    await userEvent.type(markdownField(), ' **due**')
    await select('Markdown')
    const editor = await findVisualEditor(name)
    expect(within(editor).getByText('due').tagName).toBe('STRONG')
    pasteText(editor, 'zero ')

    expect(await published()).toBe('zero uno **due**')
  })
})

it('shows the right text when the items of a list are moved', async () => {
  const sections = JSON.stringify({
    layouts: [{ name: 'standard', label: 'Standard', areas: [{ name: 'main', label: 'Contenuto' }] }],
    sections: [{ type: 'faq', label: 'Domande', fields: [{ name: 'items', label: 'Voci', type: 'list', fields: [{ name: 'answer', label: 'Risposta', type: 'markdown' }] }] }],
  })
  openContentArea('pages/chi-siamo', { 'bro/sections.json': sections, [path]: page('Chi siamo', [{ id: '1', type: 'faq', items: [{ answer: 'uno' }, { answer: 'due' }] }]) })
  await userEvent.click(await screen.findByRole('button', { name: /^Domande/ }))
  const answers = () => screen.getAllByRole('textbox', { name: 'Risposta' }).map((element) => element.textContent)
  await waitFor(() => expect(answers()).toEqual(['uno', 'due']))
  await userEvent.click(button('Sposta giù: Voci 1'))

  await waitFor(() => expect(answers()).toEqual(['due', 'uno']))
})
