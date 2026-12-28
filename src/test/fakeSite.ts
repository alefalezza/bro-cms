import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import sections from '../../site/bro/sections.json?raw'
import type { PageDocument } from '../../site/bro/astro/contract'
import { CmsError } from '../cmsError'
import { ContentWorkspace } from '../content/contentWorkspace'
import { IndexedDbDraftStore } from '../content/draftStore'
import { gitBlobId } from '../repositories/gitBlob'
import type { FileChange, RepositoryInspector, WorkflowRun } from '../repositories/repositorySelection'

/** Inspector whose operations fail, except those the scenario defines. */
export function createInspector(operations: Partial<RepositoryInspector>): RepositoryInspector {
  const unexpected = async () => { throw new Error('Unexpected GitHub request') }
  return {
    list: unexpected, inspectAll: unexpected, inspect: unexpected, readTree: unexpected, readContent: unexpected,
    readTexts: unexpected, readBlob: unexpected, commit: unexpected, listRuns: unexpected, restartRun: unexpected,
    saveSecrets: unexpected, hasSecrets: unexpected, deleteSecrets: unexpected, ...operations,
  }
}

export function page(title: string, main: PageDocument['areas'][string] = []): string {
  return JSON.stringify({ title, layout: 'standard', areas: { main } })
}

/** Workflow run of a commit, as GitHub reports it. */
export function workflowRun(state: WorkflowRun['state'], workflow = '.github/workflows/bro-deploy.yml'): WorkflowRun {
  return { id: 1, url: 'https://github.com/run', workflow, state }
}

/** Activated site held in memory. `files` is what GitHub has; change it to simulate other people's work. */
export function createFakeSite(initial: Record<string, string> = {}) {
  const files: Record<string, string> = {
    'bro/config.json': '{"version":"1.0.0","websiteName":"Site","framework":"astro"}', 'bro/sections.json': sections, ...initial,
  }
  // Every scenario starts with an empty browser.
  globalThis.indexedDB = new IDBFactory()
  const commits: { files: FileChange[]; message: string }[] = []
  const runs: WorkflowRun[] = []
  /** Null means that the token cannot use secrets. */
  const state = { rejection: null as Error | null, secrets: {} as Record<string, string> | null }
  const head = () => `commit-${commits.length}`

  /** Adapter files and images are their own identifier, so that scenarios can write one instead of a content. */
  const identify = () => Promise.all(Object.keys(files).map(async (path): Promise<[string, string]> => [
    path, /^(public|bro\/astro)\//.test(path) ? files[path] : /^(\.github|bro\/deploy|src\/layouts)\//.test(path) ? await gitBlobId(files[path]) : `blob-${path}`,
  ]))

  const inspector = createInspector({
    inspect: async () => ({
      repository: { id: 1, nodeId: 'R_1', name: 'site', owner: 'owner', description: null, private: false, defaultBranch: 'main' },
      writable: true, rootEntries: [{ name: 'bro', type: 'directory' }], packageManifest: null, adapterInstalled: true,
      config: { content: files['bro/config.json'] },
    }),
    readTree: async () => ({ head: head(), files: Object.keys(files), blobs: Object.fromEntries(await identify()) }),
    readContent: async () => new Map(Object.entries(files).filter(([path]) => /^bro\/(pages\/|navigation|redirects|sections)/.test(path))),
    commit: async (_repository, base, changes, message) => {
      if (base !== head()) throw { status: 422, message: 'Update is not a fast forward' }
      if (state.rejection) throw state.rejection
      commits.push({ files: changes, message })
      const blobs: Record<string, string> = {}
      for (const { path, content } of changes) {
        if (content === null) delete files[path]
        else files[path] = typeof content === 'string' ? content : (blobs[path] = `blob-${path}`)
      }
      return { head: head(), blobs }
    },
    readTexts: async (_repository, blobs) => {
      const texts = new Map((await identify()).map(([path, blob]) => [blob, files[path]]))
      return blobs.map((blob) => texts.get(blob) ?? null)
    },
    readBlob: async (_repository, blob) => new TextEncoder().encode(files[blob.slice('blob-'.length)] ?? blob),
    listRuns: async () => runs,
    saveSecrets: async (_repository, secrets) => {
      if (!state.secrets) throw new CmsError('secrets-permission')
      Object.assign(state.secrets, secrets)
    },
    hasSecrets: async (_repository, names) => state.secrets && names.every((name) => name in state.secrets!),
    deleteSecrets: async (_repository, names) => names.forEach((name) => delete state.secrets?.[name]),
    restartRun: async () => { runs.splice(0, runs.length, workflowRun('running')) },
  })
  /** A new workspace on the same browser storage, as after a reload or in another tab. */
  const open = () => new ContentWorkspace(inspector, new IndexedDbDraftStore())
  return { files, commits, runs, state, inspector, open }
}
