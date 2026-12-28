// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Marked } from '../../site/bro/astro/vendor/marked.js'
import '../test/layout'
import { createTextEditor, type TextEditor } from './textEditor'

const editors: TextEditor[] = []
afterEach(() => { editors.splice(0).forEach((editor) => editor.destroy()); document.body.replaceChildren() })

async function open(markdown: string) {
  const onChange = vi.fn<(markdown: string) => void>()
  const root = document.body.appendChild(document.createElement('div'))
  const editor = await createTextEditor({ root, markdown, attributes: () => ({}), onChange, onFormat: () => {} })
  editors.push(editor)
  return { editor, onChange, element: root.querySelector('[contenteditable]')! }
}

/** Pastes at the beginning of the text. */
function paste(element: Element, data: Record<string, string>) {
  fireEvent.paste(element, { clipboardData: { getData: (type: string) => data[type] ?? '', files: [], items: [], types: Object.keys(data) } })
}

describe('pasted text', () => {
  it('shows on the Site exactly the symbols that were typed', async () => {
    const lines = ['2024. Anno', '# a', '- a', '> a', '---', '5 * 3 * 2', '_x_', '<b>x</b>', '&copy;', '[a](b)', '`a`', 'a | b', '[^1]']
    const { element, onChange } = await open('')
    paste(element, { 'text/plain': lines.join('\n') })

    const site = document.createElement('div')
    site.innerHTML = new Marked().parse(onChange.mock.lastCall![0], { async: false }) as string
    expect([...site.children].map(({ tagName, textContent }) => [tagName, textContent])).toEqual(lines.map((line) => ['P', line]))
  })

  it('keeps the formats of the buttons and tables, and nothing else', async () => {
    const { element, onChange } = await open('')
    paste(element, {
      'text/html': '<style>p{color:red}</style><p><img src="https://altro.it/b.png"> Dopo</p><h1 style="color:red">Titolo</h1><p class="MsoNormal"><b>Forte</b> <s>via</s> <span style="font-size:20pt">grande</span>'
        + ' <a href="https://e.it">link</a> <a href="javascript:alert(1)">finto</a><img src="https://altro.it/a.png" alt="foto"></p><h5>Sotto</h5>'
        + '<ul><li>uno</li><li>due</li></ul><hr><pre>codice</pre><script>alert(1)</script><table><tr><th>a</th></tr><tr><td>1</td></tr></table>',
    })

    expect(onChange.mock.lastCall![0]).toBe([
      'Dopo', '## Titolo', '**Forte** via grande [link](https://e.it) finto', '### Sotto', '- uno\n- due', 'codice', '| a  |\n| :- |\n| 1  |',
    ].join('\n\n'))
  })
})

describe('pasted tables', () => {
  it.each([
    ['cells with several paragraphs', '<tr><th>a</th><th>b</th></tr><tr><td><p>1</p><p>x</p></td><td>2</td></tr>', ['a|b', '1 x|2']],
    ['a list in a cell', '<tr><th>a</th><th>b</th></tr><tr><td><ul><li>1</li><li>x</li></ul></td><td>2</td></tr>', ['a|b', '1 x|2']],
    ['merged cells', '<tr><th colspan="2">a</th><th>c</th></tr><tr><td rowspan="2">1</td><td>2</td><td>3</td></tr><tr><td>4</td><td>5</td></tr>', ['a||c', '1|2|3', '|4|5']],
    ['headers in every row', '<tr><th></th><th>b</th></tr><tr><th>r</th><td>1</td></tr><tr><th>s</th><td>2</td></tr>', ['|b', 'r|1', 's|2']],
    ['two rows of headers', '<thead><tr><th>a</th></tr><tr><th>b</th></tr></thead><tbody><tr><td>1</td></tr></tbody>', ['a', 'b', '1']],
    ['no headers', '<tr><td>a</td></tr><tr><td>1</td></tr>', ['a', '1']],
    ['the last row written first', '<tfoot><tr><td>z</td></tr></tfoot><thead><tr><th>a</th></tr></thead><tbody><tr><td>1</td></tr></tbody>', ['a', '1', 'z']],
    ['short rows', '<tr><th>a</th><th>b</th></tr><tr><td>1</td></tr>', ['a|b', '1|']],
  ])('keep every text in its column with %s', async (_name, rows, expected) => {
    const { element, onChange } = await open('')
    paste(element, { 'text/html': `<table>${rows}</table>` })

    const site = document.createElement('div')
    site.innerHTML = new Marked().parse(onChange.mock.lastCall![0], { async: false }) as string
    expect([...site.querySelectorAll('tr')].map((row) => [...row.cells].map(({ textContent }) => textContent).join('|'))).toEqual(expected)
  })
})

it('drops the pasted quotes and lists that contained only what is removed', async () => {
  const { element, onChange } = await open('')
  paste(element, { 'text/html': '<p>a</p><blockquote><hr></blockquote><ul><li><img src="https://altro.it/a.png"></li></ul><p>b</p>' })

  expect(onChange.mock.lastCall![0]).toBe('a\n\nb')
})

describe('text moved inside Bro', () => {
  it.each(['the same field', 'another field'])('keeps in %s what only a developer can write', async (place) => {
    const text = '![foto](/images/a.png) `codice` ~~via~~\n\n| a                      | b   |\n| :--------------------- | :-- |\n| ![foto](/images/b.png) | `x` |'
    const { element, editor, onChange } = await open(text)
    const clipboard: Record<string, string> = {}
    const clipboardData = { setData: (type: string, value: string) => { clipboard[type] = value }, clearData: () => {}, getData: (type: string) => clipboard[type] ?? '', files: [], items: [], types: ['text/html'] }
    editor.focus()
    fireEvent.keyDown(element, { key: 'a', ctrlKey: true })
    fireEvent.cut(element, { clipboardData })
    expect(onChange.mock.lastCall![0]).toBe('')
    const target = place === 'the same field' ? { element, onChange } : await open('')
    fireEvent.paste(target.element, { clipboardData })

    expect(target.onChange.mock.lastCall![0]).toBe(text)
  })
})

describe('buttons on the whole text', () => {
  it.each<[string, string, (editor: TextEditor) => void, string]>([
    ['makes a list of headings and paragraphs', '## a\n\nb\n\n### c', (editor) => editor.bulletList(), '- a\n- b\n- c'],
    ['removes a list', '- a\n- b', (editor) => editor.bulletList(), 'a\n\nb'],
    ['removes a list and keeps its headings', '- ## a\n- b', (editor) => editor.bulletList(), '## a\n\nb'],
    ['removes a heading', '## a', (editor) => editor.heading(2), 'a'],
    ['removes a quote', '> a', (editor) => editor.quote(), 'a'],
  ])('%s', async (_name, markdown, press, expected) => {
    const { element, editor, onChange } = await open(markdown)
    fireEvent.keyDown(element, { key: 'a', ctrlKey: true })
    press(editor)

    expect(onChange.mock.lastCall![0]).toBe(expected)
  })
})

describe('changes', () => {
  it.each<[string, (editor: TextEditor) => void]>([
    ['heading', (editor) => editor.heading(2)], ['list', (editor) => editor.bulletList()], ['quote', (editor) => editor.quote()],
  ])('reports an empty text when only an empty %s is left', async (_name, press) => {
    const { element, editor, onChange } = await open('a')
    fireEvent.keyDown(element, { key: 'a', ctrlKey: true })
    fireEvent.keyDown(element, { key: 'Backspace' })
    press(editor)

    expect(onChange.mock.lastCall![0]).toBe('')
  })

  it('writes after a divider at the beginning, without replacing it', async () => {
    const { element, onChange } = await open('---\n\ntesto')
    paste(element, { 'text/plain': 'Il ' })

    expect(onChange.mock.lastCall![0]).toBe('---\n\nIl testo')
  })

  it('writes a new nested list without blank lines', async () => {
    const { element, editor, onChange } = await open('')
    editor.bulletList()
    paste(element, { 'text/plain': 'uno' })
    fireEvent.keyDown(element, { key: 'Enter' })
    paste(element, { 'text/plain': 'due' })
    editor.indent()
    expect(onChange.mock.lastCall![0]).toBe('- uno\n  - due')
    editor.outdent()
    expect(onChange.mock.lastCall![0]).toBe('- uno\n- due')
  })

  it('writes the untouched parts as they were', async () => {
    const developer = 'Titolo\n===\n\n* uno\n* due\n\n| a | b |\n|---|---|\n| 1 | 2 |\n'
    const { element, onChange } = await open(`parola\n\n${developer}`)
    expect(onChange).not.toHaveBeenCalled()
    paste(element, { 'text/plain': 'Nuova ' })

    expect(onChange.mock.lastCall![0]).toBe(`Nuova parola\n\n${developer.trimEnd()}`)
  })

  it('returns to the original text when everything is undone', async () => {
    const { element, editor, onChange } = await open('* uno\n')
    paste(element, { 'text/plain': 'x' })
    editor.undo()

    expect(onChange.mock.lastCall![0]).toBe('* uno\n')
  })
})
