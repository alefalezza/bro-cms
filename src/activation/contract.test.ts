import { describe, expect, it } from 'vitest'
import definitionSource from '../../site/bro/sections.json?raw'
import { isValidSlug, parseNavigation, parsePage, parseSiteDefinition } from '../../site/bro/astro/contract'
import {
  checkTranslations, findTranslationConflicts, homeSlug, languageName, languageOf, languageOfAddress, parseLanguages,
} from '../../site/bro/astro/languages'
import { encodeDestination, findRedirectProblems, parseRedirects, type Redirect } from '../../site/bro/astro/redirects-contract'

const definition = parseSiteDefinition(JSON.parse(definitionSource))
const languages = { default: 'it', others: ['en', 'de'] }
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

  const main = (...menus: (string | undefined)[]) => menus.map((language) => ({ name: 'main', ...(language && { language }), pageTree: [] }))

  it.each<[string, ReturnType<typeof main>, typeof languages | null]>([
    ['in two languages', main(undefined, 'en'), languages],
    ['in two languages while languages are off', main(undefined, 'it', 'en'), null],
    ['in a language that is not of the site', main('it', 'fr'), languages],
  ])('accepts the same name %s', (_scenario, menus, settings) => {
    expect(parseNavigation(menus, [], undefined, settings)).toEqual(menus)
  })

  it.each<[string, ReturnType<typeof main>, typeof languages | null]>([
    ['in the same language', main('en', 'en'), languages], ['when one menu writes the default language', main('it', undefined), languages],
    ['without a language', main(undefined, undefined), null], ['in the same language while languages are off', main('en', 'en'), null],
  ])('rejects the same name %s', (_scenario, menus, settings) => {
    expect(() => parseNavigation(menus, [], undefined, settings)).toThrow('[1].name is duplicated: main')
  })
})

describe('languages', () => {
  it.each([
    ['index', 'it', true], ['chi-siamo', 'it', false], ['en', 'en', true], ['en/about', 'en', false], ['fr/bonjour', 'it', false], ['english', 'it', false],
  ])('gives "%s" the language %s', (slug, language, isHome) => {
    expect(languageOf(slug, languages)).toBe(language)
    expect(homeSlug(language, languages) === slug).toBe(isHome)
    expect(languageOf(slug, null)).toBeUndefined()
  })

  it('accepts languages with script and region, and a site without languages', () => {
    const settings = { default: 'it', others: ['en', 'pt-br', 'zh-hant', 'zh-hant-tw'] }
    expect(parseLanguages(settings)).toEqual(settings)
    expect(parseLanguages(undefined)).toBeNull()
  })

  it.each<[string, unknown]>([
    ['a list', ['it', 'en']], ['nothing', null], ['no default language', { others: ['en'] }], ['no other language', { default: 'it', others: [] }],
    ['a repeated language', { default: 'it', others: ['en', 'en'] }], ['the default language among the others', { default: 'it', others: ['it'] }],
    ['upper case', { default: 'it', others: ['pt-BR'] }], ['a name instead of a code', { default: 'it', others: ['english'] }],
  ])('rejects %s, naming the file', (_scenario, value) => {
    expect(() => parseLanguages(value)).toThrow('bro/config.json: languages')
  })

  it('names a language in that language', () => {
    expect(['it', 'en', 'de'].map(languageName)).toEqual(['italiano', 'English', 'Deutsch'])
  })

  const group = (...slugs: string[]) => slugs.map((slug) => ({ slug, translationGroup: 'g' }))

  it('accepts one page for each language in a group', () => {
    expect(() => checkTranslations([...group('index', 'en', 'de'), { slug: 'altro' }], languages)).not.toThrow()
  })

  it('names the files of two translations in one language, only in a site with languages', () => {
    const pages = group('chi-siamo', 'en/about', 'about')
    expect(findTranslationConflicts(pages, languages)).toEqual([['chi-siamo', 'about']])
    expect(() => checkTranslations(pages, languages)).toThrow('bro/pages/chi-siamo.json, bro/pages/about.json')
    expect(() => checkTranslations(pages, null)).not.toThrow()
  })

  it.each(['', 5, null])('rejects the group %j, only in a site with languages', (translationGroup) => {
    expect(() => checkTranslations([{ slug: 'index', translationGroup }], languages)).toThrow('bro/pages/index.json: translationGroup')
    expect(() => checkTranslations([{ slug: 'index', translationGroup }], null)).not.toThrow()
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

describe('language of a complete address', () => {
  it.each<[string, string, string, string, string]>([
    ['a developer page', '/', '', '/en/listino/', 'en'],
    ['a developer page in the default language', '/', '', '/listino/', 'it'],
    ['a site in a directory', '/demo/', '', '/demo/en/about/', 'en'],
    ['a site in a directory named as a language', '/en', '', '/en/chi-siamo/', 'it'],
    ['Pages with a prefix', '/demo', 'info', '/demo/info/en/about/', 'en'],
    ['a home built as a file', '/demo', '', '/demo/en.html', 'en'],
  ])('is found for %s', (_scenario, base, prefix, address, language) => {
    expect(languageOfAddress(address, base, prefix, languages)).toBe(language)
  })
})
