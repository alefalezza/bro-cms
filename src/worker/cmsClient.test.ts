import { describe, expect, it, vi } from 'vitest'
import { createCmsClient, type WorkerRequest, type WorkerResponse } from './cmsClient'

class FakeWorker {
  onmessage: ((event: { data: WorkerResponse }) => void) | null = null
  onerror: (() => void) | null = null
  onmessageerror: (() => void) | null = null
  requests: (WorkerRequest & { id: number })[] = []
  postMessage(request: WorkerRequest & { id: number }) { this.requests.push(request) }
  terminate() {}
  respond(response: Omit<WorkerResponse, 'id'>) {
    this.onmessage?.({ data: { id: this.requests.at(-1)!.id, ...response } })
  }
}

function setup() {
  const workers: FakeWorker[] = []
  const onUnauthorized = vi.fn()
  const client = createCmsClient({
    onUnauthorized,
    createWorker: () => {
      workers.push(new FakeWorker())
      return workers.at(-1) as unknown as Worker
    },
  })
  return { client, workers, onUnauthorized }
}

describe('CMS client', () => {
  it('preserves the error code across the Worker boundary', async () => {
    const { client, workers } = setup()
    const result = client.listSites()
    workers[0].respond({ error: { code: 'rate-limited', message: 'slow down' } })

    await expect(result).rejects.toMatchObject({ code: 'rate-limited' })
  })

  it('announces a rejected token only while that token is in use', async () => {
    const { client, workers, onUnauthorized } = setup()
    const rejected = { error: { code: 'unauthorized' as const, message: '' } }
    void client.setToken('old')
    const current = client.listSites()
    workers[0].respond(rejected)
    await expect(current).rejects.toMatchObject({ code: 'unauthorized' })
    expect(onUnauthorized).toHaveBeenCalledOnce()

    const late = client.listSites()
    const lateId = workers[0].requests.at(-1)!.id
    void client.setToken('new')
    workers[0].onmessage?.({ data: { id: lateId, ...rejected } })
    await expect(late).rejects.toMatchObject({ code: 'unauthorized' })
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('restarts a failed Worker and restores its session on the next call', async () => {
    const { client, workers } = setup()
    void client.setToken('token')
    workers[0].respond({})
    const interrupted = client.listSites()
    workers[0].onerror?.()
    await expect(interrupted).rejects.toMatchObject({ code: 'worker-failed' })

    const retried = client.listSites()
    expect(workers[1].requests.map(({ command }) => command)).toEqual(['setToken', 'listSites'])
    workers[1].respond({ result: [] })
    await expect(retried).resolves.toEqual([])
  })
})
