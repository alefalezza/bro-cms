// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { preparePreviewDocument } from './previewDocument'

const files: Record<string, { type: string; text: string }> = {
  '/a.png': { type: 'image/png', text: 'A' }, '/site.css': { type: 'text/css', text: 'body { background: url(/a.png) }' },
  '/css/main.css': { type: 'text/css', text: '@import "part.css"; b { color: red }' }, '/css/part.css': { type: 'text/css', text: 'i { background: url(../a.png) }' },
  '/menu.js': { type: 'text/javascript', text: 'menu("</script>")' },
}
const dataUrl = 'data:image/png;base64,QQ=='

async function prepare(html: string, tailwind: string | null = null): Promise<Document> {
  const result = await preparePreviewDocument(html, async (address) => {
    const file = files[address]
    if (!file) throw new Error('missing')
    return { type: file.type, bytes: new TextEncoder().encode(file.text) }
  }, { address: '/', scrollTop: 120, tailwind })
  return new DOMParser().parseFromString(result, 'text/html')
}

describe('preview document', () => {
  it('embeds images, styles, and scripts of the site', async () => {
    const document = await prepare(`<head><link rel="stylesheet" href="/site.css?v=1"><script defer src="/menu.js"></script></head>
      <body><img src="/a.png" srcset="/a.png 1x, /a.png 2x"><div style="background:url('/a.png')"></div></body>`)

    expect(document.querySelector('img')?.getAttribute('src')).toBe(dataUrl)
    expect(document.querySelector('img')?.getAttribute('srcset')).toBe(`${dataUrl} 1x, ${dataUrl} 2x`)
    expect(document.querySelector('div')?.getAttribute('style')).toContain(dataUrl)
    expect(document.head.innerHTML).toContain(`url("${dataUrl}")`)
    const script = document.querySelector<HTMLScriptElement>('head script')!
    expect(script.defer).toBe(true)
    expect(atob(script.getAttribute('src')!.replace('data:text/javascript;base64,', ''))).toBe(files['/menu.js'].text)
  })

  it('includes styles imported by a public stylesheet and resolves their relative addresses', async () => {
    const document = await prepare('<link rel="stylesheet" href="/css/main.css"><img srcset="/a.png 1x,/a.png 2x">')

    expect(document.head.innerHTML).toContain(`i { background: url("${dataUrl}") }`)
    expect(document.querySelector('img')?.getAttribute('srcset')).toBe(`${dataUrl} 1x, ${dataUrl} 2x`)
  })

  it('keeps external and missing addresses', async () => {
    const document = await prepare('<img src="https://example.org/a.png"><img src="/missing.png">')

    expect([...document.querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual(['https://example.org/a.png', '/missing.png'])
  })

  it('leaves out alternate styles and keeps addresses that contain commas, quotes, or parentheses', async () => {
    const icon = `url("data:image/svg+xml,<path fill='url(/a.png)'/>")`
    const document = await prepare(`<link rel="alternate stylesheet" href="/site.css"><style>i { background: ${icon} }</style>
      <img srcset="https://img.example/w_3,h_2/a.jpg 300w, /a.png 600w">`)

    expect(document.head.innerHTML).not.toContain('body {')
    expect(document.head.innerHTML).toContain(icon)
    expect(document.querySelector('img')?.getAttribute('srcset')).toBe(`https://img.example/w_3,h_2/a.jpg 300w, ${dataUrl} 600w`)
  })

  it('adds the Tailwind compiler only when requested', async () => {
    expect((await prepare('', 'tailwind()')).head.innerHTML).toContain('tailwind()')
    expect((await prepare('')).querySelectorAll('head script')).toHaveLength(0)
  })
})

describe('links in the preview frame', () => {
  afterEach(() => { vi.restoreAllMocks() })

  /** Runs the script of a prepared page here, where the window is its own parent. */
  async function click(href: string) {
    const prepared = await prepare(`<a href="${href}">x</a><h2 id="servizi"></h2>`)
    const messages = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined)
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    document.body.innerHTML = prepared.body.innerHTML
    const target = document.getElementById('servizi')!
    target.scrollIntoView = vi.fn()
    // Listeners of earlier scenarios would handle the click first.
    const listeners = new AbortController()
    const add = window.addEventListener.bind(window)
    vi.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => add(type, listener, { signal: listeners.signal }))
    new Function(prepared.body.querySelector('script')!.textContent!)()
    scroll.mockClear()
    const isFollowed = document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    listeners.abort()
    return { isFollowed, messages: messages.mock.calls.map(([message]) => message), toTop: scroll.mock.calls.length, toSection: vi.mocked(target.scrollIntoView).mock.calls.length }
  }

  it.each([
    ['opens another page through Bro', 'contatti/', { messages: [{ type: 'bro-preview-link', href: '/contatti/' }], toTop: 0, toSection: 0 }],
    ['reports the full address of another site', 'https://example.org/a', { messages: [{ type: 'bro-preview-link', href: 'https://example.org/a' }], toTop: 0, toSection: 0 }],
    ['scrolls to a section of the same page', '/#servizi', { messages: [], toTop: 0, toSection: 1 }],
    ['returns to the top of the same page', '/', { messages: [], toTop: 1, toSection: 0 }],
    ['ignores a link without an address yet', '', { messages: [], toTop: 0, toSection: 0 }],
  ])('%s', async (_scenario, href, expected) => {
    expect(await click(href)).toEqual({ isFollowed: false, ...expected })
  })
})
