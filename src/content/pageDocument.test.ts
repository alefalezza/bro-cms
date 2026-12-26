import { describe, expect, it } from 'vitest'
import type { SiteDefinition } from '../../site/bro/astro/contract'
import { changeLayout, findPageProblems, pageAddress, slugify } from './pageDocument'

const area = (name: string) => ({ name, label: name })
const definition: SiteDefinition = {
  layouts: [{ name: 'wide', label: 'Wide', areas: [area('main'), area('side')] }, { name: 'single', label: 'Single', areas: [area('main')] }],
  sections: [{ type: 'cards', label: 'Cards', fields: [
    { name: 'items', label: 'Items', type: 'list', fields: [{ name: 'link', label: 'Link', type: 'link', required: true }] },
  ] }],
}

describe('page document', () => {
  it.each([['Perché noi', 'perche-noi'], ['  Caffè & Tè! ', 'caffe-te'], ['???', '']])('proposes the address of "%s"', (title, slug) => {
    expect(slugify(title)).toBe(slug)
  })

  it.each([['index', '', '/'], ['index', 'cms', '/cms/'], ['noi', 'cms', '/cms/noi/']])('gives %s with prefix "%s" the address %s', (slug, prefix, address) => {
    expect(pageAddress(slug, prefix)).toBe(address)
  })

  it('keeps every section when the new layout has fewer areas', () => {
    const page = { title: 'A', layout: 'wide', areas: { main: [{ id: '1', type: 'cards' }], side: [{ id: '2', type: 'cards' }] } }

    expect(changeLayout(page, 'single', definition).areas).toEqual({ main: [{ id: '1', type: 'cards' }, { id: '2', type: 'cards' }] })
  })

  it('locates problems in list items and undeclared sections', () => {
    const page = { title: 'A', layout: 'single', areas: { main: [{ id: '1', type: 'cards', items: [{ link: '/a/' }, {}] }, { id: '2', type: 'old' }] } }

    expect(findPageProblems(page, definition)).toEqual([
      { sectionId: '1', path: 'items[1].link', code: 'required' }, { sectionId: '2', path: 'type', code: 'unknown-section' },
    ])
  })
})
