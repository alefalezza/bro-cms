// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest'
import { isPreserved } from './preservation'
import { createConverter } from './textEditor'

let convert: (markdown: string) => string
beforeAll(async () => { convert = await createConverter() })

describe('texts that the visual editor can keep', () => {
  it.each([
    ['the text of the guide', '## Un titolo\n\nUn paragrafo con una parola in **grassetto** e una in *corsivo*.\n\n- primo punto\n- secondo punto\n\n[Scrivici](/contatti/)'],
    ['other symbols for the same formats', '__forte__ e _corsivo_ e ***tutti***\n\nTitolo\n===\n\nSotto\n---'],
    ['nested lists', '* a\n* b\n    * c\n\n1. uno\n2. due\n   - tre'],
    ['a list that does not start from one', '3. tre\n4. quattro'],
    ['a spaced list', '- a\n\n  para\n- b'],
    ['line breaks', 'riga uno  \nriga due\\\ntre\nquattro<br>cinque'],
    ['a quote', '> citazione\n>\n> due'],
    ['code', '`a*b` e\n\n```js\nx < 1 && y\n```\n\n    codice'],
    ['a divider and deleted text', 'a\n\n---\n\n~~via~~'],
    ['escaped and plain symbols', '5 \\* 3 e \\_x\\_ e 5 * 3 e snake_case_nome e 2 < 3 & 4 > 1\n\n2024\\. Anno\n\nnota [1] e {{ x }}'],
    ['links', '[a](/x/ "Titolo") <https://e.it> https://auto.it [m](mailto:a@b.it) [t](tel:+39) [h](#orari) [b][1]\n\n[1]: /x/'],
    ['entities', '&copy; 2024 &nbsp;x'],
    ['an image and a table', '![alt](/images/a.png)\n\n| a | b |\n| --- | :-: |\n| 1 | **2** |'],
    ['tasks', '- [ ] a\n- [x] b'],
    ['a space that prevents a format', '**a **b'],
    ['a format inside a word', 'pre**me**dio'],
    ['blank lines', 'a\n\n\n\nb'],
    ['an empty text', ''],
  ])('accepts %s', (_name, markdown) => {
    expect(isPreserved(markdown, convert)).toBe(true)
  })
})

describe('texts that stay in Markdown', () => {
  it.each([
    ['an element', 'Testo <span class="x">y</span>'],
    ['a block', '<div id="orari">\n\nciao\n\n</div>'],
    ['a comment', 'a\n\n<!-- nota -->\n\nb'],
  ])('refuses %s, although the conversion would keep it', (_name, markdown) => {
    expect(isPreserved(markdown, (text) => text)).toBe(false)
  })

  it.each([['longer', '| a |\n| - |\n| 1 | 2 |'], ['shorter', '| a | b |\n| - | - |\n| 1 |']])('refuses a table with a row %s than the header', (_name, markdown) => {
    expect(isPreserved(markdown, convert)).toBe(false)
  })

  it.each([
    ['loses a table', (text: string) => text.split('\n\n')[0]],
    ['joins two words', (text: string) => text.replace('** *', '***')],
    ['cannot read the text', () => { throw new Error('Unknown node') }],
  ])('refuses a text when the conversion %s', (_name, conversion) => {
    expect(isPreserved('**uno** *due*\n\n| a |\n| --- |\n| 1 |', conversion)).toBe(false)
  })
})
