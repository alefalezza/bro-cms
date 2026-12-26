import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RenderedPage } from './pageRenderer'
import { createPreviewClient } from './previewClient'
import type { PreviewResponse } from './previewWorker'

afterEach(() => { vi.useRealTimers() })

const request = { files: {}, paths: [], slug: 'index' }
const page: RenderedPage = { address: '/', html: '<p>', usesTailwind: false, notices: [] }

function setup(respond: ((id: number) => PreviewResponse) | null) {
  const workers: { terminate: ReturnType<typeof vi.fn> }[] = []
  const client = createPreviewClient(() => {
    const worker = {
      onmessage: null as ((event: MessageEvent<PreviewResponse>) => void) | null, terminate: vi.fn(),
      postMessage({ id }: { id: number }) { if (respond) worker.onmessage?.({ data: respond(id) } as MessageEvent<PreviewResponse>) },
    }
    workers.push(worker)
    return worker as unknown as Worker
  })
  return { client, workers }
}

describe('preview client', () => {
  it('returns the rendered page', async () => {
    await expect(setup((id) => ({ id, page })).client.render(request)).resolves.toEqual(page)
  })

  it('reports why a page cannot be rendered', async () => {
    await expect(setup((id) => ({ id, error: 'text.astro: broken', isFatal: false })).client.render(request))
      .rejects.toMatchObject({ code: 'preview-failed', message: 'text.astro: broken' })
  })

  it('starts a new Worker after the compiler could not be loaded', async () => {
    const { client, workers } = setup((id) => ({ id, error: 'network', isFatal: true }))
    await expect(client.render(request)).rejects.toMatchObject({ message: 'network' })
    await client.render(request).catch(() => undefined)

    expect(workers).toHaveLength(2)
  })

  it('stops the Worker when closed and does not start another', async () => {
    const { client, workers } = setup(null)
    const result = expect(client.render(request)).rejects.toMatchObject({ message: 'closed' })
    client.dispose()
    await result
    await expect(client.render(request)).rejects.toMatchObject({ message: 'closed' })

    expect(workers).toHaveLength(1)
    expect(workers[0].terminate).toHaveBeenCalled()
  })

  it('renders only the newest waiting page after site code that never ends', async () => {
    vi.useFakeTimers()
    const { client, workers } = setup(null)
    const endless = expect(client.render(request)).rejects.toMatchObject({ message: 'the page took too long' })
    const replaced = expect(client.render(request)).rejects.toMatchObject({ message: 'replaced by a newer request' })
    const newest = client.render(request).catch(() => undefined)
    await vi.advanceTimersByTimeAsync(30_000)
    await Promise.all([endless, replaced])

    expect(workers[0].terminate).toHaveBeenCalledOnce()
    expect(workers).toHaveLength(2)
    client.dispose()
    await newest
  })
})
