import { describe, expect, it } from 'vitest'
import {
  parseContentDataset,
  parseContentFiles,
  serializeContentDataset,
  type ContentDataset,
} from './contentData'

const page = {
  title: 'About', slug: 'about', createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z', author: 'Jane-Doe',
}
const document = { title: 'About', metadata: [{ description: 'Our site' }], content: { blocks: [] } }
const valid: ContentDataset = {
  pagesIndex: [page], pageDocuments: { about: document },
  navigation: [{ name: 'Main', pageTree: [{ label: 'About', slug: 'about', children: [] }, { label: 'Docs', url: 'https://example.com/docs', children: [] }] }],
}

const expectInvalid = (value: unknown) => expect(() => parseContentDataset(value as Parameters<typeof parseContentDataset>[0])).toThrow('Invalid CMS content data')

describe('CMS content data contracts', () => {
  it('accepts a complete dataset with nested internal and external navigation', () => {
    const result = parseContentDataset(valid)
    expect(result.pagesIndex[0].slug).toBe('about')
    expect(result.navigation[0].pageTree[1].url).toBe('https://example.com/docs')
  })

  it.each([
    ['duplicate slug', { ...valid, pagesIndex: [page, { ...page, title: 'Other' }] }],
    ['invalid slug', { ...valid, pagesIndex: [{ ...page, slug: 'About us' }] }],
    ['invalid username', { ...valid, pagesIndex: [{ ...page, author: '-jane' }] }],
    ['invalid timestamp', { ...valid, pagesIndex: [{ ...page, createdAt: '2026-01-01T10:00:00Z' }] }],
    ['updated before created', { ...valid, pagesIndex: [{ ...page, updatedAt: '2025-01-01T10:00:00.000Z' }] }],
    ['empty document metadata item', { ...valid, pageDocuments: { about: { ...document, metadata: ['bad'] } } }],
    ['document title mismatch', { ...valid, pageDocuments: { about: { ...document, title: 'Different' } } }],
    ['mixed destinations', { ...valid, navigation: [{ name: 'Main', pageTree: [{ label: 'Bad', slug: 'about', url: 'https://example.com', children: [] }] }] }],
    ['missing destination', { ...valid, navigation: [{ name: 'Main', pageTree: [{ label: 'Bad', children: [] }] }] }],
    ['unknown internal page', { ...valid, navigation: [{ name: 'Main', pageTree: [{ label: 'Bad', slug: 'missing', children: [] }] }] }],
    ['unsupported external URL', { ...valid, navigation: [{ name: 'Main', pageTree: [{ label: 'Bad', url: 'mailto:test@example.com', children: [] }] }] }],
    ['orphan document', { ...valid, pageDocuments: { about: document, orphan: document } }],
    ['missing document', { ...valid, pageDocuments: {} }],
  ])('rejects %s', (_, invalidDataset) => expectInvalid(invalidDataset))

  it.each([
    ['pages index', { ...valid, pagesIndex: undefined }],
    ['navigation', { ...valid, navigation: undefined }],
    ['page files', { ...valid, pageDocuments: undefined }],
  ])('rejects missing %s', (_, incomplete) => expectInvalid(incomplete))

  it('preserves nested extension properties through parse and serialize', () => {
    const extended = {
      pagesIndex: [{ ...page, extension: { nested: [null, false, 42, 'value'] } }],
      pageDocuments: {
        about: {
          ...document,
          metadata: [{ description: 'Our site', extra: { enabled: true } }],
          content: { blocks: [], custom: [{ key: 'value' }] },
          extension: { nested: { flag: true } },
        },
      },
      navigation: [{ name: 'Main', pageTree: [{ label: 'About', slug: 'about', children: [], extra: { rank: 1 } }], extension: ['x'] }],
    }
    expect(parseContentFiles(serializeContentDataset(extended))).toEqual(extended)
  })

  it('parses and serializes the repository file representation', () => {
    const files = serializeContentDataset(valid)
    expect(files.pagesIndex).toContain('"slug": "about"')
    expect(parseContentFiles(files)).toEqual(valid)
  })

  it('rejects missing required repository files', () => {
    const files = serializeContentDataset(valid)
    expect(() => parseContentFiles({ ...files, pagesIndex: undefined })).toThrow()
    expect(() => parseContentFiles({ ...files, navigation: undefined })).toThrow()
    expect(() => parseContentFiles({ ...files, pageDocuments: {} })).toThrow()
  })
})
