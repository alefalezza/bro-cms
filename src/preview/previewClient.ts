import { CmsError } from '../cmsError'
import type { PreviewRequest, RenderedPage } from './pageRenderer'
import type { PreviewResponse } from './previewWorker'

export interface PreviewClient {
  render(request: PreviewRequest): Promise<RenderedPage>
  dispose(): void
}

/** Includes the first download of the compiler, about 5 MB. */
const timeLimit = 30_000

function startWorker(): Worker {
  return new Worker(new URL('./previewWorker.ts', import.meta.url), { type: 'module' })
}

interface PendingRequest { id: number; request: PreviewRequest; resolve(page: RenderedPage): void; reject(error: Error): void }

/** Renders one page at a time. Of the requests that wait, only the newest is useful. */
export function createPreviewClient(createWorker: () => Worker = startWorker): PreviewClient {
  let worker: Worker | null = null
  let active: PendingRequest | null = null
  let waiting: PendingRequest | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let nextId = 0
  let isDisposed = false

  function fail(request: PendingRequest | null, reason: string) {
    request?.reject(new CmsError('preview-failed', reason))
  }

  // Code of the site can run forever: only stopping the Worker interrupts it.
  function discardWorker() {
    worker?.terminate()
    worker = null
  }

  function finish(settle: (request: PendingRequest) => void) {
    clearTimeout(timer)
    const finished = active
    active = null
    if (finished) settle(finished)
    startNext()
  }

  function startNext() {
    if (active || !waiting) return
    active = waiting
    waiting = null
    worker ??= connect()
    timer = setTimeout(() => {
      discardWorker()
      finish((request) => fail(request, 'the page took too long'))
    }, timeLimit)
    worker.postMessage({ ...active.request, id: active.id })
  }

  function connect(): Worker {
    const created = createWorker()
    created.onmessage = ({ data }: MessageEvent<PreviewResponse>) => {
      if (data.id !== active?.id) return
      if ('page' in data) return finish((request) => request.resolve(data.page))
      if (data.isFatal) discardWorker()
      finish((request) => fail(request, data.error))
    }
    created.onerror = ({ message }) => {
      if (created !== worker) return
      discardWorker()
      finish((request) => fail(request, message || 'the preview did not start'))
    }
    return created
  }

  return {
    render: (request) => new Promise((resolve, reject) => {
      const next = { id: nextId++, request, resolve, reject }
      if (isDisposed) return fail(next, 'closed')
      fail(waiting, 'replaced by a newer request')
      waiting = next
      startNext()
    }),
    dispose: () => {
      isDisposed = true
      clearTimeout(timer)
      discardWorker()
      fail(active, 'closed')
      fail(waiting, 'closed')
      active = waiting = null
    },
  }
}
