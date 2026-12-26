import { Octokit } from '@octokit/rest'
import sodium from 'libsodium-wrappers'
import { describe, expect, it, vi } from 'vitest'
import { OctokitRepositoryInspector, type RepositoryNode } from './octokitRepositoryInspector'
import { toCmsError } from '../cmsError'
import type { RepositorySummary } from './repositorySelection'

const node: RepositoryNode = {
  id: 'R_1', databaseId: 1, name: 'site', description: null, isPrivate: true, isArchived: false, isEmpty: false,
  viewerPermission: 'WRITE', owner: { login: 'owner' }, defaultBranchRef: { name: 'trunk' },
  root: { entries: [{ name: 'bro', type: 'tree' }, { name: 'README.md', type: 'blob' }] },
  config: { text: '{"websiteName":"Caffè"}' }, manifest: null, adapter: null,
}
const summary: RepositorySummary = {
  id: 1, nodeId: 'R_1', name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'trunk',
}

/** Runs the real Octokit against canned HTTP responses. */
function setup(respond: (url: URL, body: Record<string, unknown>) => { status?: number; body: unknown; headers?: Record<string, string> }) {
  const fetch = vi.fn(async (input: string, options: RequestInit) => {
    const { status = 200, body, headers } = respond(new URL(input), JSON.parse(String(options.body ?? '{}')))
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })
  })
  const log = { debug() {}, info() {}, warn() {}, error() {} }
  return { fetch, inspector: new OctokitRepositoryInspector(new Octokit({ request: { fetch }, log })) }
}

describe('Octokit repository inspector', () => {
  it('lists repositories from every page', async () => {
    const { inspector } = setup((url) => {
      const page = Number(url.searchParams.get('page') ?? 1)
      return {
        body: [{ id: page, node_id: `R_${page}`, name: `site-${page}`, owner: { login: 'owner' }, description: null, private: true, default_branch: 'main' }],
        headers: page === 1 ? { link: '<https://api.github.com/user/repos?page=2>; rel="next"' } : undefined,
      }
    })

    expect((await inspector.list()).map(({ name }) => name)).toEqual(['site-1', 'site-2'])
  })

  it('reads current branch, permissions, and accented content of one repository', async () => {
    const { inspector } = setup(() => ({ body: { data: { repository: node } } }))

    await expect(inspector.inspect('owner', 'site')).resolves.toEqual({
      repository: summary, writable: true,
      rootEntries: [{ name: 'bro', type: 'directory' }, { name: 'README.md', type: 'file' }],
      config: { content: '{"websiteName":"Caffè"}' }, packageManifest: null, adapterInstalled: false,
    })
  })

  it.each<[string, Partial<RepositoryNode>]>([
    ['archived', { isArchived: true }], ['read-only', { viewerPermission: 'READ' }],
  ])('marks an %s repository as not writable', async (_scenario, overrides) => {
    const { inspector } = setup(() => ({ body: { data: { repository: { ...node, ...overrides } } } }))

    await expect(inspector.inspect('owner', 'site')).resolves.toMatchObject({ writable: false })
  })

  it('does not mistake missing contents for an empty repository', async () => {
    const { inspector } = setup(() => ({ body: { data: { repository: { ...node, root: null, config: null } } } }))

    await expect(inspector.inspect('owner', 'site')).rejects.toMatchObject({ code: 'unreadable' })
  })

  it('uses the real default branch of a repository without commits', async () => {
    const empty = { ...node, isEmpty: true, defaultBranchRef: null, root: null, config: null }
    const { inspector } = setup((url, body) => {
      if (url.pathname === '/repos/owner/site') return { body: { default_branch: 'trunk' } }
      const batch = 'ids' in (body.variables as object)
      return { body: { data: batch ? { nodes: [empty] } : { repository: empty } } }
    })
    const expected = { repository: { defaultBranch: 'trunk' }, rootEntries: [] }

    await expect(inspector.inspect('owner', 'site')).resolves.toMatchObject(expected)
    await expect(inspector.inspectAll([summary])).resolves.toMatchObject([expected])
  })

  it.each([[502, [null]], [401, null]])('handles HTTP %i on a batch', async (status, expected) => {
    const { inspector } = setup(() => ({ status, body: { message: 'failed' } }))
    const result = inspector.inspectAll([summary])

    // Temporary failures leave repositories unverified; a rejected token must surface.
    if (expected) await expect(result).resolves.toEqual(expected)
    else await expect(result).rejects.toMatchObject({ status })
  })

  it('inspects many repositories in batches and preserves their order', async () => {
    const { fetch, inspector } = setup((_url, body) => {
      const { ids } = body.variables as { ids: string[] }
      return { body: { data: { nodes: ids.map((id) => ({ ...node, id })) } } }
    })
    const repositories = Array.from({ length: 120 }, (_, index) => ({ ...summary, nodeId: `R_${index}` }))

    const inspections = await inspector.inspectAll(repositories)

    expect(inspections.map((inspection) => inspection?.repository.nodeId)).toEqual(repositories.map(({ nodeId }) => nodeId))
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('keeps accessible repositories when another in the batch fails', async () => {
    const { inspector } = setup(() => ({
      body: { data: { nodes: [node, null] }, errors: [{ type: 'NOT_FOUND', message: 'missing' }] },
    }))

    const [accessible, missing] = await inspector.inspectAll([summary, { ...summary, nodeId: 'R_2' }])

    expect(accessible).toMatchObject({ repository: summary })
    expect(missing).toBeNull()
  })

  it('treats a repository without commits as an empty tree', async () => {
    const { inspector } = setup(() => ({ status: 409, body: { message: 'Git Repository is empty.' } }))

    await expect(inspector.readTree(summary)).resolves.toEqual({ head: null, files: [], blobs: {} })
  })

  it('refuses a file list that GitHub truncated', async () => {
    const { inspector } = setup((url) => ({
      body: url.pathname.includes('/git/ref/') ? { object: { sha: 'head' } } : { tree: [], truncated: true },
    }))

    await expect(inspector.readTree(summary)).rejects.toMatchObject({ code: 'too-large' })
  })

  it('adds files in one commit on top of the reviewed one without forcing the branch', async () => {
    const { fetch, inspector } = setup((url) => ({ body: gitResponse(url) }))

    await inspector.commit(summary, 'head', [{ path: 'bro/config.json', content: '{"name":"Caffè"}' }], 'Install')

    const writes = fetch.mock.calls.filter(([, { method }]) => method !== 'GET')
      .map(([url, options]) => ({ path: new URL(url).pathname.split('/git/')[1], body: JSON.parse(String(options.body)) }))
    expect(writes).toEqual([
      { path: 'trees', body: { base_tree: 'old-tree', tree: [{ path: 'bro/config.json', content: '{"name":"Caffè"}', mode: '100644', type: 'blob' }] } },
      { path: 'commits', body: { message: 'Install', tree: 'new-tree', parents: ['head'] } },
      { path: 'refs/heads%2Ftrunk', body: { sha: 'new-commit', force: false } },
    ])
  })

  it('uploads binary files, deletes files, and returns the new identifiers', async () => {
    const { fetch, inspector } = setup((url) => ({ body: gitResponse(url) }))

    const result = await inspector.commit(summary, 'head', [
      { path: 'public/images/a.png', content: new Uint8Array([1, 255]) }, { path: 'bro/pages/old.json', content: null },
    ], 'Update')

    expect(result).toEqual({ head: 'new-commit', blobs: { 'public/images/a.png': 'new-blob' } })
    const body = (path: string) => JSON.parse(String(fetch.mock.calls.find(([url, { method }]) => method === 'POST' && url.endsWith(path))?.[1].body))
    expect(body('/git/blobs')).toEqual({ content: 'Af8=', encoding: 'base64' })
    expect(body('/git/trees').tree).toMatchObject([
      { path: 'public/images/a.png', sha: 'new-blob' }, { path: 'bro/pages/old.json', sha: null },
    ])
  })

  it('reads Bro content at every depth, also when it needs several requests', async () => {
    const { fetch, inspector } = setup((_url, { query }) => ({ body: { data: { repository: Object.fromEntries(
      [...String(query).matchAll(/(file\d+): object\(oid: "([^"]+)/g)].map(([, name, blob]) => [name, { text: `text of ${blob}` }]),
    ) } } }))
    const pages = Array.from({ length: 60 }, (_value, index) => `bro/pages/a/b/${index}.json`)
    const paths = [...pages, 'bro/navigation.json', 'bro/redirects.json', 'bro/sections.json']
    const blobs = Object.fromEntries([...paths, 'bro/config.json', 'bro/pages/note.txt', 'src/x.json'].map((path) => [path, path]))

    expect([...await inspector.readContent(summary, { head: 'abc', files: [], blobs })]).toEqual(paths.map((path) => [path, `text of ${path}`]))
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('reads several source files in one request', async () => {
    const { fetch, inspector } = setup(() => ({ body: { data: { repository: {
      file0: { text: 'uno', isTruncated: false }, file1: { text: 'due', isTruncated: true }, file2: null,
    } } } }))

    await expect(inspector.readTexts(summary, ['a', 'b', 'c'])).resolves.toEqual(['uno', null, null])
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('decodes a binary file', async () => {
    const { inspector } = setup(() => ({ body: { content: 'Af8=\n', encoding: 'base64' } }))

    await expect(inspector.readBlob(summary, 'blob')).resolves.toEqual(new Uint8Array([1, 255]))
  })

  it('reads and restarts the workflow runs of a commit', async () => {
    const run = { id: 7, html_url: 'https://github.com/run/7', path: '.github/workflows/bro-deploy.yml' }
    const { fetch, inspector } = setup(() => ({ body: { workflow_runs: [
      { ...run, status: 'queued', conclusion: null }, { ...run, status: 'in_progress', conclusion: null }, { ...run, status: 'completed', conclusion: 'failure' },
      { ...run, status: 'completed', conclusion: 'success' },
    ] } }))

    expect((await inspector.listRuns(summary, 'abc')).map(({ state }) => state))
      .toEqual(['waiting', 'running', 'failed', 'succeeded'])
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('head_sha')).toBe('abc')
    await inspector.restartRun(summary, 7)
    expect(new URL(fetch.mock.calls[1][0]).pathname).toBe('/repos/owner/site/actions/runs/7/rerun')
  })

  it('saves secrets that only the private key of the repository can read', async () => {
    await sodium.ready
    const { publicKey, privateKey } = sodium.crypto_box_keypair()
    const { fetch, inspector } = setup((url) => url.pathname.endsWith('/public-key')
      ? { body: { key: sodium.to_base64(publicKey, sodium.base64_variants.ORIGINAL), key_id: '7' } } : { status: 201, body: {} })
    await inspector.saveSecrets(summary, { BRO_FTP_PASSWORD: 'pàss word' })

    const [url, options] = fetch.mock.calls[1]
    const { encrypted_value, key_id } = JSON.parse(String(options.body))
    expect([options.method, new URL(url).pathname, key_id]).toEqual(['PUT', '/repos/owner/site/actions/secrets/BRO_FTP_PASSWORD', '7'])
    const encrypted = sodium.from_base64(encrypted_value, sodium.base64_variants.ORIGINAL)
    expect(sodium.to_string(sodium.crypto_box_seal_open(encrypted, publicKey, privateKey))).toBe('pàss word')
  })

  it('tells a missing Secrets permission from missing secrets', async () => {
    const refused = setup(() => ({ status: 403, body: { message: 'Resource not accessible by personal access token' } })).inspector
    await expect(refused.saveSecrets(summary, { A: 'x' })).rejects.toMatchObject({ code: 'secrets-permission' })
    await expect(refused.hasSecrets(summary, ['A'])).resolves.toBeNull()

    const { inspector } = setup(() => ({ body: { total_count: 1, secrets: [{ name: 'A' }] } }))
    await expect(inspector.hasSecrets(summary, ['A'])).resolves.toBe(true)
    await expect(inspector.hasSecrets(summary, ['A', 'B'])).resolves.toBe(false)
  })

  it('creates a README first when the repository has no commits', async () => {
    const { fetch, inspector } = setup((url) => ({ body: gitResponse(url) }))

    await inspector.commit(summary, null, [{ path: 'package.json', content: '{}' }], 'Install')

    expect(new URL(fetch.mock.calls[0][0]).pathname).toBe('/repos/owner/site/contents/README.md')
    const commit = fetch.mock.calls.find(([url, { method }]) => method === 'POST' && url.endsWith('/git/commits'))
    expect(JSON.parse(String(commit?.[1].body)).parents).toEqual(['first'])
  })

  it.each([
    ['a missing Workflows permission', 403, 'Resource not accessible by personal access token', 'workflow-permission'],
    ['a protected branch', 422, 'Repository rule violations found', 'protected-branch'],
    ['a branch that moved', 422, 'Update is not a fast forward', 'conflict'],
  ])('explains %s when writing', async (_scenario, status, message, code) => {
    const { inspector } = setup((url) => url.pathname.includes('/git/refs/')
      ? { status, body: { message } } : { body: gitResponse(url) })
    const result = inspector.commit(summary, 'head', [{ path: '.github/workflows/x.yml', content: '' }], 'Install')

    await expect(result.catch((error) => { throw toCmsError(error) })).rejects.toMatchObject({ code })
  })
})

function gitResponse({ pathname }: URL): unknown {
  if (pathname.includes('/contents/')) return { commit: { sha: 'first' } }
  if (pathname.endsWith('/git/blobs')) return { sha: 'new-blob' }
  if (pathname.endsWith('/git/trees')) return { sha: 'new-tree' }
  if (pathname.endsWith('/git/commits')) return { sha: 'new-commit' }
  return { tree: { sha: 'old-tree' } }
}
