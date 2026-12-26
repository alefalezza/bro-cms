import type { ActivationOptions } from '../activation/activationPlan'
import type { ActivationPreview } from '../activation/siteActivation'
import { CmsError, type CmsErrorCode } from '../cmsError'
import type { ContentAction, ContentView, Deployment, ImageData } from '../content/contentView'
import type { PreviewFiles } from '../preview/previewFiles'
import type { ListedSite, Site } from '../repositories/repositorySelection'

export interface CmsClient {
  setToken(token: string): Promise<void>
  listSites(): Promise<ListedSite[]>
  openSite(owner: string, name: string): Promise<Site>
  /** Omit the options to reread the repository and get the default ones. */
  previewActivation(owner: string, name: string, options?: ActivationOptions): Promise<ActivationPreview>
  activateSite(owner: string, name: string, options: ActivationOptions, reviewedHead: string | null): Promise<Site>
  /** Applies an action to the site content and returns the complete updated view. */
  content(owner: string, name: string, action: ContentAction): Promise<ContentView>
  /** Reads an image or another file of the site, including uploads not published yet. */
  readAsset(owner: string, name: string, address: string): Promise<ImageData>
  /** Sources and drafts needed to render the Bro Pages of a site. */
  readPreviewFiles(owner: string, name: string): Promise<PreviewFiles>
  readDeployment(owner: string, name: string): Promise<Deployment>
  restartDeployment(owner: string, name: string, runId: number): Promise<void>
  /** Whether the FTP credentials are saved on GitHub; null when the token cannot tell. */
  hasCredentials(owner: string, name: string): Promise<boolean | null>
  /** Number of unpublished changes of every site in this browser. */
  countDrafts(): Promise<number>
  clear(): Promise<void>
}

export type WorkerRequest =
  | { command: 'setToken'; token: string }
  | { command: 'listSites' | 'countDrafts' | 'clear' }
  | { command: 'openSite' | 'readDeployment' | 'hasCredentials' | 'readPreviewFiles'; owner: string; name: string }
  | { command: 'content'; owner: string; name: string; action: ContentAction }
  | { command: 'readAsset'; owner: string; name: string; address: string }
  | { command: 'restartDeployment'; owner: string; name: string; runId: number }
  | { command: 'previewActivation'; owner: string; name: string; options?: ActivationOptions }
  | { command: 'activateSite'; owner: string; name: string; options: ActivationOptions; reviewedHead: string | null }

export interface WorkerResponse {
  id: number
  result?: unknown
  error?: { code: CmsErrorCode; message: string }
}

function startWorker(): Worker {
  return new Worker(new URL('./cmsWorker.ts', import.meta.url), { type: 'module' })
}

export interface CmsClientOptions {
  /** Called when GitHub rejects the current token. */
  onUnauthorized?: () => void
  createWorker?: () => Worker
}

export function createCmsClient({ onUnauthorized, createWorker = startWorker }: CmsClientOptions = {}): CmsClient {
  let worker: Worker | null = null
  let sessionToken: string | null = null
  let nextId = 0
  const pending = new Map<number, { token: string | null; resolve(value: unknown): void; reject(reason: Error): void }>()

  // A failed Worker never answers again: drop it, so that the next call starts a new one.
  function discard(failed: Worker) {
    if (failed !== worker) return
    failed.terminate()
    worker = null
    pending.forEach(({ reject }) => reject(new CmsError('worker-failed')))
    pending.clear()
  }

  function connect(): Worker {
    const created = createWorker()
    created.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      const request = pending.get(data.id)
      if (!request) return
      pending.delete(data.id)
      if (!data.error) return request.resolve(data.result)
      request.reject(new CmsError(data.error.code, data.error.message))
      // Ignore late answers that concern a previous token.
      if (data.error.code === 'unauthorized' && request.token && request.token === sessionToken) onUnauthorized?.()
    }
    created.onerror = () => discard(created)
    created.onmessageerror = () => discard(created)
    // Restore the session in a replacement Worker before it receives any other command.
    if (sessionToken) created.postMessage({ command: 'setToken', token: sessionToken, id: nextId++ })
    return created
  }

  function call<T>(request: WorkerRequest): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      worker ??= connect()
      const id = nextId++
      pending.set(id, { token: sessionToken, resolve: resolve as (value: unknown) => void, reject })
      worker.postMessage({ ...request, id })
    })
  }

  return {
    setToken: (token) => {
      sessionToken = token
      return call({ command: 'setToken', token })
    },
    listSites: () => call({ command: 'listSites' }),
    openSite: (owner, name) => call({ command: 'openSite', owner, name }),
    previewActivation: (owner, name, options) => call({ command: 'previewActivation', owner, name, options }),
    activateSite: (owner, name, options, reviewedHead) =>
      call({ command: 'activateSite', owner, name, options, reviewedHead }),
    content: (owner, name, action) => call({ command: 'content', owner, name, action }),
    readAsset: (owner, name, address) => call({ command: 'readAsset', owner, name, address }),
    readPreviewFiles: (owner, name) => call({ command: 'readPreviewFiles', owner, name }),
    readDeployment: (owner, name) => call({ command: 'readDeployment', owner, name }),
    restartDeployment: (owner, name, runId) => call({ command: 'restartDeployment', owner, name, runId }),
    hasCredentials: (owner, name) => call({ command: 'hasCredentials', owner, name }),
    countDrafts: () => call({ command: 'countDrafts' }),
    clear: () => {
      sessionToken = null
      return call({ command: 'clear' })
    },
  }
}
