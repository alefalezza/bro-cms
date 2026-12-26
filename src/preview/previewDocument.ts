import type { ImageData } from '../content/contentView'
import { previewSite } from './previewSite'
import { findStyleImports, findUrls, rewriteStyle } from './styles'

/** Reads a file of the site from its address; rejects when it does not exist. */
export type ReadAsset = (address: string) => Promise<ImageData>

export type PreviewMessage = { type: 'bro-preview-link'; href: string } | { type: 'bro-preview-scroll'; top: number }

/**
 * Prepares rendered HTML for an isolated frame. The frame has no address of its own
 * and cannot reach the repository, so every file of the site is embedded.
 */
export async function preparePreviewDocument(html: string, readAsset: ReadAsset, options: { address: string; scrollTop: number; tailwind: string | null }): Promise<string> {
  // A parsed document is inert: nothing in it runs or is downloaded here.
  const document = new DOMParser().parseFromString(html, 'text/html')
  const embed = async (address: string) => (isSiteAddress(address) ? toDataUrl(await readAsset(withoutSuffix(address))) : address)
  const embedOrKeep = (address: string) => embed(address).catch(() => address)
  const embedStyle = async (css: string) => {
    const urls = findUrls(css).filter(({ address }) => isSiteAddress(address))
    const embedded = await Promise.all(urls.map(({ address }) => embedOrKeep(address)))
    let end = 0
    return urls.map(({ text, index }, position) => {
      const part = `${css.slice(end, index)}url("${embedded[position]}")`
      end = index + text.length
      return part
    }).join('') + css.slice(end)
  }

  document.querySelectorAll('base, meta[http-equiv="refresh" i], meta[http-equiv="content-security-policy" i]').forEach((element) => element.remove())
  await Promise.all([
    ...[...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]:not([rel~="alternate"])')].map(async (link) => {
      const address = link.getAttribute('href')!
      if (!isSiteAddress(address)) return
      const css = await readStyle(address, readAsset)
      if (css === null) return
      const style = document.createElement('style')
      if (link.media) style.media = link.media
      style.textContent = css
      link.replaceWith(style)
    }),
    ...[...document.querySelectorAll<HTMLScriptElement>('script[src]')].map(async (script) => {
      // As an address, unlike as text, the script keeps its order and the effect of `defer`.
      script.setAttribute('src', await embedOrKeep(script.getAttribute('src')!))
    }),
    ...[...document.querySelectorAll('image[href]')].map(async (image) => image.setAttribute('href', await embedOrKeep(image.getAttribute('href')!))),
    ...['src', 'poster'].flatMap((name) => [...document.querySelectorAll(`img[${name}], source[${name}], video[${name}], audio[${name}]`)]
      .map(async (element) => element.setAttribute(name, await embedOrKeep(element.getAttribute(name)!)))),
    ...[...document.querySelectorAll('[srcset]')].map(async (element) => {
      const sources = await Promise.all(splitSources(element.getAttribute('srcset')!).map(async ({ address, size }) => `${await embedOrKeep(address)} ${size}`.trim()))
      element.setAttribute('srcset', sources.join(', '))
    }),
  ])
  // After the linked styles, whose addresses need the same treatment.
  await Promise.all([
    ...[...document.querySelectorAll('style')].map(async (style) => { style.textContent = await embedStyle(style.textContent) }),
    ...[...document.querySelectorAll('[style*="url("]')].map(async (element) => element.setAttribute('style', await embedStyle(element.getAttribute('style')!))),
  ])

  if (options.tailwind) appendScript(document.head, options.tailwind)
  const style = document.createElement('style')
  style.textContent = '.bro-preview-unavailable { padding: .75rem 1rem; border: 1px dashed currentColor; opacity: .6; font: .875rem/1.4 sans-serif; }'
  document.head.prepend(style)
  appendScript(document.body, `(${connectFrame})(${Number(options.scrollTop)}, ${JSON.stringify(previewSite + options.address)})`)
  return `<!doctype html>\n${document.documentElement.outerHTML}`
}

/** Runs inside the frame, as text: it cannot use anything declared in this file. */
function connectFrame(scrollTop: number, pageUrl: string) {
  const send = (message: unknown) => window.parent.postMessage(message, '*')
  let isRestored = false
  const restore = () => window.scrollTo({ top: scrollTop, behavior: 'instant' })
  restore()
  // The page can grow when images and generated styles are ready; until then its position is not the User's.
  addEventListener('load', () => {
    restore()
    setTimeout(() => { restore(); isRestored = true }, 100)
  })
  addEventListener('scroll', () => { if (isRestored) send({ type: 'bro-preview-scroll', top: window.scrollY }) }, { passive: true })
  addEventListener('click', (event) => {
    const href = (event.target as Element | null)?.closest?.('a[href]')?.getAttribute('href')
    if (typeof href !== 'string' || event.defaultPrevented) return
    // Also for an empty address: the frame would open Bro itself.
    event.preventDefault()
    if (!href) return
    // The frame has no address of its own, so relative links are resolved here.
    const url = new URL(href, pageUrl)
    const page = new URL(pageUrl)
    const withoutSlash = (path: string) => path.replace(/\/$/, '')
    if (url.origin !== page.origin) send({ type: 'bro-preview-link', href: url.href })
    else if (withoutSlash(url.pathname) !== withoutSlash(page.pathname)) send({ type: 'bro-preview-link', href: url.pathname })
    else if (url.hash) document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  })
  addEventListener('submit', (event) => event.preventDefault())
}

/** Text of a stylesheet in `public`, with its imports included and its addresses relative to the site. */
async function readStyle(address: string, readAsset: ReadAsset): Promise<string | null> {
  const texts = new Map<string, string>()
  const load = async (path: string): Promise<void> => {
    if (texts.has(path)) return
    texts.set(path, '')
    texts.set(path, toText(await readAsset(path)))
    await Promise.all(findStyleImports(texts.get(path)!).map((name) => load(resolveAddress(path, name)).catch(() => undefined)))
  }
  const include = (path: string, parents: string[]): string => rewriteStyle(texts.get(path) ?? '', {
    importStyle: (name) => {
      const imported = resolveAddress(path, name)
      return parents.includes(imported) ? null : include(imported, [...parents, imported])
    },
    resolveUrl: (name) => new URL(name, previewSite + path).href.slice(previewSite.length),
  })
  const start = withoutSuffix(address)
  try {
    await load(start)
    return include(start, [start])
  } catch {
    return null
  }
}

function resolveAddress(from: string, address: string): string {
  return new URL(address, previewSite + from).pathname
}

/** Addresses can contain commas: only one that ends an address or its size separates two images. */
function splitSources(sources: string): { address: string; size: string }[] {
  return [...sources.matchAll(/(\S*[^\s,])(?:\s+([^,]+))?\s*(?:,|$)/g)].map(([, address, size = '']) => ({ address, size: size.trim() }))
}

function appendScript(parent: HTMLElement, code: string): void {
  const script = parent.ownerDocument.createElement('script')
  script.textContent = code.replace(/<\/script/gi, '<\\/script')
  parent.append(script)
}

function isSiteAddress(address: string): boolean {
  return address.startsWith('/') && !address.startsWith('//')
}

function withoutSuffix(address: string): string {
  return address.replace(/[?#].*$/, '')
}

function toText({ bytes }: ImageData): string {
  return new TextDecoder().decode(bytes)
}

function toDataUrl({ bytes, type }: ImageData): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }))
  })
}
