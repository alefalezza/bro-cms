import { CmsError } from '../cmsError'

/** One changed file that has not been published yet. */
export interface Draft {
  path: string
  /** GitHub content the User started from; null when the file did not exist. */
  base: string | null
  /** New content; null deletes the file. */
  content: string | Uint8Array | null
  /** Page file that this one replaces, when the Page address was changed. */
  movedFrom?: string
  /** The Page published here has been deleted: discarding this draft restores what led to it, whatever its content now. */
  wasDeleted?: boolean
}

export interface DraftStore {
  load(site: string): Promise<Draft[]>
  /** Saves and removes drafts together: after a failure, none of them has changed. */
  update(site: string, saved: Draft[], removed: string[]): Promise<void>
  /** Removes published drafts, except those that another tab has changed in the meantime. */
  removePublished(site: string, published: Draft[]): Promise<void>
  /** Number of drafts in every site, without the images: alone, they are not changes. */
  count(): Promise<number>
}

const storeName = 'drafts'

/** The `bro_` prefix lets logout find and delete the database. */
export class IndexedDbDraftStore implements DraftStore {
  private database: Promise<IDBDatabase> | null = null

  async load(site: string): Promise<Draft[]> {
    const records = await this.run<(Draft & { site: string })[]>('readonly', (store) => store.getAll(siteRange(site)))
    return records.map(({ site: _site, ...draft }) => draft)
  }

  async update(site: string, saved: Draft[], removed: string[]): Promise<void> {
    if (saved.length + removed.length === 0) return
    await this.run('readwrite', (store) => {
      const requests = [...removed.map((path) => store.delete([site, path])), ...saved.map((draft) => store.put({ ...draft, site }))]
      return requests[requests.length - 1] as IDBRequest
    })
  }

  async removePublished(site: string, published: Draft[]): Promise<void> {
    if (published.length === 0) return
    await this.run('readwrite', (store) => {
      const requests = published.map(({ path, content }) => {
        const request = store.get([site, path])
        request.onsuccess = () => {
          const current = request.result as Draft | undefined
          // Images never change after the upload.
          if (current?.content === content || content instanceof Uint8Array) store.delete([site, path])
        }
        return request
      })
      return requests[requests.length - 1]
    })
  }

  async count(): Promise<number> {
    const records = await this.run<Draft[]>('readonly', (store) => store.getAll())
    return records.filter(({ content }) => !(content instanceof Uint8Array)).length
  }

  private async run<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    try {
      const database = await (this.database ??= this.open())
      return await new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(storeName, mode)
        const request = operation(transaction.objectStore(storeName))
        // Wait for the transaction: a successful request can still be rolled back.
        transaction.oncomplete = () => resolve(request.result)
        transaction.onabort = () => reject(transaction.error)
      })
    } catch (error) {
      this.database = null
      throw new CmsError('storage', error instanceof Error ? error.message : undefined)
    }
  }

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('bro_drafts', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: ['site', 'path'] })
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        // Close when another context deletes the database, otherwise logout could not remove the drafts.
        request.result.onversionchange = () => {
          request.result.close()
          this.database = null
        }
        resolve(request.result)
      }
    })
  }
}

function siteRange(site: string): IDBKeyRange {
  return IDBKeyRange.bound([site], [site, []])
}
