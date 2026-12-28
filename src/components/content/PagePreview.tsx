import { useEffect, useRef, useState } from 'react'
import { Monitor, Smartphone, Undo2, X } from 'lucide-react'
import type { ImageData } from '../../content/contentView'
import type { PreviewNotice } from '../../preview/pageRenderer'
import { createPreviewClient, type PreviewClient } from '../../preview/previewClient'
import { preparePreviewDocument, type PreviewMessage } from '../../preview/previewDocument'
import { ErrorMessage } from '../ErrorMessage'
import { Loader } from '../Loader'
import { useContent } from './contentContext'

const refreshDelay = 400
const devices = [{ name: 'Computer', width: 1280, Icon: Monitor }, { name: 'Telefono', width: 390, Icon: Smartphone }]
const noticeText: Record<PreviewNotice['kind'], string> = {
  module: 'Componenti o librerie', style: 'Stili', script: 'Script', content: 'Raccolte di contenuti Astro',
}

/** Shows a Page with its unpublished changes, rendered by the components of the site. */
export function PagePreview({ slug, onClose }: { slug: string; onClose(): void }) {
  const { api, owner, name, view } = useContent()
  /** Page reached through a link of the preview. */
  const [visited, setVisited] = useState<string | null>(null)
  const [device, setDevice] = useState(devices[0])
  const [content, setContent] = useState<{ html: string; notices: PreviewNotice[] } | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [isRefreshing, setIsRefreshing] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [linkMessage, setLinkMessage] = useState<string | null>(null)
  const client = useRef<PreviewClient | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const scrollTop = useRef(0)
  const assets = useRef(new Map<string, Promise<ImageData>>())
  const shown = visited !== null && view.pages.some((page) => page.slug === visited) ? visited : slug

  useEffect(() => () => {
    client.current?.dispose()
    client.current = null
  }, [])

  // The view changes when a draft has been stored, so the preview always includes it.
  useEffect(() => {
    let current = true
    const refresh = async () => {
      setIsRefreshing(true)
      try {
        const files = await api.readPreviewFiles(owner, name)
        // The panel may have been closed, or a newer change may have arrived.
        if (!current) return
        client.current ??= createPreviewClient()
        const page = await client.current.render({ ...files, slug: shown })
        const tailwind = page.usesTailwind ? (await import('@tailwindcss/browser?raw')).default : null
        if (!current) return
        const readAsset = (address: string) => {
          const known = assets.current.get(address)
          if (known) return known
          const asset = api.readAsset(owner, name, address)
          assets.current.set(address, asset)
          // A missing file can be added later.
          asset.catch(() => assets.current.delete(address))
          return asset
        }
        const html = await preparePreviewDocument(page.html, readAsset, { address: page.address, scrollTop: scrollTop.current, tailwind })
        if (!current) return
        setContent({ html, notices: page.notices })
        setError(null)
      } catch (cause) {
        if (current) setError(cause)
      }
      if (current) setIsRefreshing(false)
    }
    const timer = setTimeout(refresh, refreshDelay)
    return () => { current = false; clearTimeout(timer) }
  }, [api, owner, name, view, shown, attempt])

  useEffect(() => {
    const receive = ({ source, data }: MessageEvent<PreviewMessage>) => {
      if (!frame.current || source !== frame.current.contentWindow) return
      if (data?.type === 'bro-preview-scroll') scrollTop.current = Number(data.top) || 0
      if (data?.type !== 'bro-preview-link') return
      const address = String(data.href).replace(/[?#].*$/, '').replace(/\/?$/, '/')
      const target = view.pages.find((page) => page.address === address)
      setLinkMessage(target ? null : `“${data.href}” non è una pagina di Bro: l’anteprima non può aprirla.`)
      if (!target || target.slug === shown) return
      scrollTop.current = 0
      setVisited(target.slug)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [view, shown])

  const shownPage = view.pages.find((page) => page.slug === shown)
  return (
    <section className="preview" aria-label="Anteprima" onKeyDown={({ key }) => { if (key === 'Escape') onClose() }}>
      <div className="preview-bar">
        <strong>Anteprima{shown !== slug && `: ${shownPage?.title || shown}`}</strong>
        <span className="secondary">{isRefreshing ? 'Aggiornamento...' : error === null ? 'Aggiornata' : ''}</span>
        {shown !== slug && <button type="button" className="btn-secondary" onClick={() => { scrollTop.current = 0; setVisited(null); setLinkMessage(null) }}><Undo2 />Torna alla pagina</button>}
        {devices.map((option) => (
          <button type="button" className="btn-tool" key={option.name} title={option.name} aria-label={option.name} aria-pressed={option === device} onClick={() => setDevice(option)}><option.Icon /></button>
        ))}
        <button type="button" className="btn-icon" title="Chiudi anteprima" aria-label="Chiudi anteprima" onClick={onClose}><X /></button>
      </div>
      {error !== null && <ErrorMessage error={error} onRetry={() => { setError(null); setIsRefreshing(true); setAttempt((count) => count + 1) }} />}
      {linkMessage && <p className="notice" role="status">{linkMessage}</p>}
      {content && content.notices.length > 0 && (
        <details className="notice">
          <summary>Alcune parti si vedranno solo nel sito pubblicato</summary>
          <ul>{content.notices.map(({ kind, name: item }) => <li key={`${kind}-${item}`}>{noticeText[kind]}: {item}</li>)}</ul>
        </details>
      )}
      {!content && error === null && <div className="preview-frame"><Loader>Preparazione dell’anteprima...</Loader></div>}
      {content && (
        <ScaledFrame width={device.width}>
          {/* Without `allow-same-origin`, scripts of the site cannot reach the token or the drafts. */}
          <iframe ref={frame} title="Pagina in anteprima" sandbox="allow-scripts" srcDoc={content.html} />
        </ScaledFrame>
      )}
    </section>
  )
}

/** Shows its content at a fixed width, reduced to the available space. */
function ScaledFrame({ width, children }: { width: number; children: React.ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => setSize({ width: contentRect.width, height: contentRect.height }))
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])

  const scale = Math.min(1, size.width / width) || 1
  return (
    <div className="preview-frame" ref={container}>
      <div style={{ width, height: size.height / scale, transform: `scale(${scale})`, marginLeft: Math.max(0, (size.width - width) / 2) }}>{children}</div>
    </div>
  )
}
