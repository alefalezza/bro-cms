import type { SelectionOutcome } from '../repositories/repositoryApplication'
import type { EligibleRepository, RepositorySummary } from '../repositories/repositorySelection'

export interface CmsClient {
  setToken(token: string): Promise<void>
  listRepositories(): Promise<EligibleRepository[]>
  select(repository: RepositorySummary): Promise<SelectionOutcome>
  initialize(repository: RepositorySummary): Promise<void>
  clear(): Promise<void>
  terminate(): void
}

export function createCmsClient(): CmsClient {
  const worker = new Worker(new URL('./cmsWorker.ts', import.meta.url), { type: 'module' })
  let nextId = 0
  const pending = new Map<number, { resolve(value: unknown): void; reject(reason: Error): void }>()

  worker.onmessage = ({ data }: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
    const request = pending.get(data.id)
    if (!request) return
    pending.delete(data.id)
    if (data.error) request.reject(new Error(data.error))
    else request.resolve(data.result)
  }

  const rejectPending = (reason: Error) => {
    pending.forEach(({ reject }) => reject(reason))
    pending.clear()
  }

  worker.onerror = () => rejectPending(new Error('CMS Worker failed'))
  worker.onmessageerror = () => rejectPending(new Error('CMS Worker message failed'))

  function call<T>(message: { command: string; [key: string]: unknown }): Promise<T> {
    const id = nextId++
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      try {
        worker.postMessage({ ...message, id })
      } catch (error) {
        pending.delete(id)
        reject(error instanceof Error ? error : new Error('CMS Worker request failed'))
      }
    })
  }

  return {
    setToken: (token) => call<void>({ command: 'setToken', token }),
    listRepositories: () => call<EligibleRepository[]>({ command: 'listRepositories' }),
    select: (repository) => call<SelectionOutcome>({ command: 'select', repository }),
    initialize: (repository) => call<void>({ command: 'initialize', repository }),
    clear: () => call<void>({ command: 'clear' }),
    terminate: () => { rejectPending(new Error('CMS Worker terminated')); worker.terminate() },
  }
}
