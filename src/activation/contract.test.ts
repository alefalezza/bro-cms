import { describe, expect, it } from 'vitest'
import definitionSource from '../../site/bro/sections.json?raw'
import { isValidSlug, parseNavigation, parsePage, parseSiteDefinition } from '../../site/bro/astro/contract'
import { encodeDestination, findRedirectProblems, parseRedirects, type Redirect } from '../../site/bro/astro/redirects-contract'

const definition = parseSiteDefinition(JSON.parse(definitionSource))
const text = { id: 'a', type: 'text', body: 'Testo **forte**' }
const page = { title: 'Chi siamo', layout: 'standard', areas: { main: [text] } }
const cards = (item: object) => ({ id: 'c', type: 'cards', items: [item] })

function parseWith(section: object) {
  return () => parsePage({ ...page, areas: { main: [section] } }, definition, 'bro/pages/x.json')
}

describe('page content', () => {
  it('preserves section order, values, and unknown properties', () => {
    const content = { ...page, extra: { rank: 1 }, areas: { main: [cards({ title: 'Uno', note: 'x' }), text] } }

    expect(parsePage(content, definition, 'x')).toEqual(content)
  })

  it.each<[string, object, string]>([
    ['an undeclared section', { id: 'b', type: 'video' }, 'areas.main[0].type is not declared: video'],
    ['a missing required field', { id: 'b', type: 'text', body: ' ' }, 'areas.main[0].body is required'],
    ['a missing field inside a list', cards({ text: 'x' }), 'areas.main[0].items[0].title is required'],
    ['a script link', cards({ title: 'x', link: 'javascript:alert(1)' }), 'is not a valid link'],
    ['a value outside the allowed ones', { id: 'b', type: 'text-image', body: 'x', image: '/a.jpg', imagePosition: 'top' }, 'is not an allowed value'],
  ])('rejects %s, naming file and field', (_scenario, section, problem) => {
    expect(parseWith(section)).toThrow('bro/pages/x.json')
    expect(parseWith(section)).toThrow(problem)
  })

  it.each<[string, object]>([
    ['duplicate section ids', { ...page, areas: { main: [text, text] } }],
    ['an undeclared area', { ...page, areas: { sidebar: [] } }],
    ['an undeclared layout', { ...page, layout: 'wide' }],
  ])('rejects %s', (_scenario, value) => {
    expect(() => parsePage(value, definition, 'x')).toThrow('Invalid Bro content')
  })
})

describe('section definitions', () => {
  it.each<[string, object]>([
    ['a list inside a list', { name: 'a', label: 'A', type: 'list', fields: [{ name: 'b', label: 'B', type: 'list', fields: [] }] }],
    ['a field with a reserved name', { name: 'id', label: 'Id', type: 'text' }],
    ['an unknown field type', { name: 'a', label: 'A', type: 'color' }],
  ])('rejects %s', (_scenario, field) => {
    const value = { ...definition, sections: [{ type: 'x', label: 'X', fields: [field] }] }
    expect(() => parseSiteDefinition(value)).toThrow('Invalid Bro content')
  })
})

describe('navigation', () => {
  const menu = (item: object) => [{ name: 'main', pageTree: [{ label: 'Voce', children: [], ...item }] }]

  it.each<[string, object]>([
    ['a Bro page', { slug: 'about' }], ['a developer page', { url: '/contatti/' }], ['an external site', { url: 'https://example.com' }],
  ])('accepts a link to %s', (_scenario, item) => {
    expect(parseNavigation(menu(item), ['about'])).toEqual(menu(item))
  })

  it.each<[string, object]>([
    ['no destination', {}], ['two destinations', { slug: 'about', url: '/a' }], ['a missing page', { slug: 'gone' }],
    ['a protocol-relative address', { url: '//example.com' }], ['a script', { url: 'javascript:alert(1)' }],
  ])('rejects %s', (_scenario, item) => {
    expect(() => parseNavigation(menu(item), ['about'])).toThrow('Invalid Bro content')
  })
})

it.each([['index', true], ['servizi/consulenza-2/fiscale', true], ['servizi/index', false], ['index/a', false], ['a//b', false], ['a/', false], ['a/../b', false], ['A', false]])(
  'tells whether "%s" is a page address: %s', (slug, isValid) => {
    expect(isValidSlug(slug)).toBe(isValid)
  },
)

describe('redirects', () => {
  const problems = (redirects: Redirect[]) => findRedirectProblems(redirects, ['azienda'], { files: ['/listino.pdf', '/docs/index.html'], pages: ['/azienda/'] })

  it('preserves valid redirects and unknown properties', () => {
    const redirects = [
      { from: '/', slug: 'azienda', note: 'x' }, { from: '/Vecchio/listino.html', url: 'https://example.com/' }, { from: '/a', url: '/b/' }, { from: '/b/', slug: 'azienda' },
    ]
    expect(parseRedirects(redirects, ['azienda'])).toEqual(redirects)
    expect(problems(redirects)).toEqual([[], [], [], []])
  })

  it.each(['', 'chi-siamo', '//x', '/a//b', '/a/../b', '/perché/', '/a?b=1', 'https://example.com/a', '/index.html', '/a/index.html', '/404.html', '/404/', '/500.html'])('rejects the old address "%s"', (from) => {
    expect(problems([{ from, slug: 'azienda' }])[0]).toContain('from-invalid')
  })

  it.each(['/listino.pdf', '/listino.pdf/', '/listino.pdf/a', '/docs/'])('rejects %s because a file in public/ is in the way', (from) => {
    expect(problems([{ from, slug: 'azienda' }])).toEqual([['from-is-file']])
  })

  it.each<[string, Partial<Redirect>]>([
    ['no destination', {}], ['two destinations', { slug: 'azienda', url: '/x/' }], ['a missing Page', { slug: 'altra' }], ['a script', { url: 'javascript:alert(1)' }],
  ])('rejects %s', (_scenario, destination) => {
    expect(problems([{ from: '/a/', ...destination }])).toEqual([['destination']])
  })

  it('reports only the repeated address and only the redirects inside a circle', () => {
    expect(problems([{ from: '/a/', slug: 'azienda' }, { from: '/a', slug: 'azienda' }])).toEqual([[], ['from-duplicated']])
    expect(problems([{ from: '/a/', url: '/b#x' }, { from: '/b/', url: '/c/' }, { from: '/c/', url: '/b/' }, { from: '/d/', url: '/d' }]))
      .toEqual([[], ['loop'], ['loop'], ['loop']])
  })

  it('does not see a circle where a page interrupts it', () => {
    expect(problems([{ from: '/azienda', url: '/vecchia/' }, { from: '/vecchia/', url: '/azienda/' }])).toEqual([[], []])
  })

  it('encodes characters that would stop the build, keeping existing escapes', () => {
    expect(encodeDestination('https://e.it/l’azienda%20"x"?a=1&b=2#c')).toBe('https://e.it/l%E2%80%99azienda%20%22x%22?a=1&b=2#c')
  })

  it('names the file and the redirect that stop the build', () => {
    expect(() => parseRedirects([{ from: '/a/', slug: 'altra' }], [])).toThrow('bro/redirects.json: [0]')
    expect(() => parseRedirects({}, [])).toThrow('bro/redirects.json')
  })
})
