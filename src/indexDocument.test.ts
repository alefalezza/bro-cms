import { expect, it } from 'vitest'
import html from '../index.html?raw'

it('names no other server in the document of the application', () => {
  expect(html).not.toMatch(/(?:https?:)?\/\/[a-z]/)
})

it('says what Bro is without running scripts', () => {
  expect(html).toMatch(/<title>[^<]*CMS gratuito[^<]*<\/title>/)
  expect(html).toMatch(/<meta name="description" content="[^"]*sito statico/)
})
