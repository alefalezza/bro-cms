import type { Octokit } from '@octokit/rest'
import { adapterPath } from '../activation/activationPlan'
import { CmsError, toCmsError } from '../cmsError'
import { encryptSecret } from './encryptSecret'
import type {
  FileChange, RepositoryInspection, RepositoryInspector, RepositorySummary, RepositoryTree, WorkflowRun,
} from './repositorySelection'

export interface RepositoryNode {
  id: string
  databaseId: number
  name: string
  description: string | null
  isPrivate: boolean
  isArchived: boolean
  isEmpty: boolean
  viewerPermission: 'ADMIN' | 'MAINTAIN' | 'WRITE' | 'TRIAGE' | 'READ' | null
  owner: { login: string }
  defaultBranchRef: { name: string } | null
  root: { entries?: { name: string; type: string }[] } | null
  config: { text?: string | null } | null
  manifest: { text?: string | null } | null
  adapter: { __typename: string } | null
}

// HEAD resolves to the current default branch, whatever its name.
const repositoryFields = `
  fragment RepositoryFields on Repository {
    id databaseId name description isPrivate isArchived isEmpty viewerPermission
    owner { login }
    defaultBranchRef { name }
    root: object(expression: "HEAD:") { ... on Tree { entries { name type } } }
    config: object(expression: "HEAD:bro/config.json") { __typename ... on Blob { text } }
    manifest: object(expression: "HEAD:package.json") { ... on Blob { text } }
    adapter: object(expression: "HEAD:${adapterPath}") { __typename }
  }`

const batchSize = 50

export class OctokitRepositoryInspector implements RepositoryInspector {
  private readonly octokit: Octokit

  constructor(octokit: Octokit) {
    this.octokit = octokit
  }

  async list(): Promise<RepositorySummary[]> {
    const repositories = await this.octokit.paginate(
      this.octokit.repos.listForAuthenticatedUser, { sort: 'updated', per_page: 100 },
    )
    // An update between two page requests can shift a repository onto both pages.
    const unique = new Map(repositories.map((repository) => [repository.id, repository]))
    return [...unique.values()].map((repository) => ({
      id: repository.id,
      nodeId: repository.node_id,
      name: repository.name,
      owner: repository.owner.login,
      description: repository.description,
      private: repository.private,
      defaultBranch: repository.default_branch,
    }))
  }

  async inspectAll(repositories: RepositorySummary[]): Promise<(RepositoryInspection | null)[]> {
    const batches: RepositorySummary[][] = []
    for (let start = 0; start < repositories.length; start += batchSize) {
      batches.push(repositories.slice(start, start + batchSize))
    }
    return (await Promise.all(batches.map((batch) => this.inspectBatch(batch)))).flat()
  }

  async inspect(owner: string, name: string): Promise<RepositoryInspection> {
    const { repository } = await this.octokit.graphql<{ repository: RepositoryNode | null }>(
      `query($owner: String!, $name: String!) { repository(owner: $owner, name: $name) { ...RepositoryFields } } ${repositoryFields}`,
      { owner, name },
    )
    if (!repository) throw new CmsError('not-found')
    if (!hasContents(repository)) throw new CmsError('unreadable')
    return toInspection(repository, repository.defaultBranchRef?.name ?? await this.readDefaultBranch(owner, name))
  }

  async readTree({ owner, name: repo, defaultBranch }: RepositorySummary): Promise<RepositoryTree> {
    const head = await this.octokit.git.getRef({ owner, repo, ref: `heads/${defaultBranch}` }).then(
      ({ data }) => data.object.sha,
      (error) => {
        // GitHub answers 409 to Git requests on a repository without commits.
        if (error.status === 409) return null
        throw error
      },
    )
    if (!head) return { head, files: [], blobs: {} }
    const { data } = await this.octokit.git.getTree({ owner, repo, tree_sha: head, recursive: '1' })
    if (data.truncated) throw new CmsError('too-large')
    const files = data.tree.filter(({ type }) => type !== 'tree')
    return { head, files: files.map(({ path }) => path), blobs: Object.fromEntries(files.map(({ path, sha }) => [path, sha])) }
  }

  async readContent(repository: RepositorySummary, { blobs }: RepositoryTree): Promise<Map<string, string>> {
    const paths = Object.keys(blobs).filter((path) => /^bro\/(?:pages\/.+|navigation|redirects|sections)\.json$/.test(path))
    const texts = await this.readTexts(repository, paths.map((path) => blobs[path]))
    // An unreadable file stays in the result as empty text, so it is reported instead of being taken for missing.
    return new Map(paths.map((path, index) => [path, texts[index] ?? '']))
  }

  async readTexts({ owner, name }: RepositorySummary, blobs: string[]): Promise<(string | null)[]> {
    const batches: string[][] = []
    for (let start = 0; start < blobs.length; start += batchSize) batches.push(blobs.slice(start, start + batchSize))
    return (await Promise.all(batches.map(async (batch) => {
      const { repository } = await this.octokit.graphql<{ repository: Record<string, { text?: string | null; isTruncated?: boolean } | null> }>(
        `query($owner: String!, $name: String!) { repository(owner: $owner, name: $name) {
          ${batch.map((blob, index) => `file${index}: object(oid: ${JSON.stringify(blob)}) { ... on Blob { text isTruncated } }`).join('\n')}
        } }`,
        { owner, name },
      )
      return batch.map((_blob, index) => {
        const file = repository[`file${index}`]
        return file?.isTruncated ? null : file?.text ?? null
      })
    }))).flat()
  }

  async readBlob({ owner, name: repo }: RepositorySummary, blob: string): Promise<Uint8Array> {
    const { data } = await this.octokit.git.getBlob({ owner, repo, file_sha: blob })
    return Uint8Array.from(atob(data.content.replace(/\s/g, '')), (character) => character.charCodeAt(0))
  }

  async listRuns({ owner, name: repo }: RepositorySummary, head: string): Promise<WorkflowRun[]> {
    const { data } = await this.octokit.actions.listWorkflowRunsForRepo({ owner, repo, head_sha: head })
    return data.workflow_runs.map((run) => ({
      id: run.id, url: run.html_url, workflow: run.path,
      state: run.status === 'in_progress' ? 'running' : run.status !== 'completed' ? 'waiting'
        : ['success', 'skipped', 'neutral'].includes(run.conclusion ?? '') ? 'succeeded' : 'failed',
    }))
  }

  async restartRun({ owner, name: repo }: RepositorySummary, id: number): Promise<void> {
    await this.octokit.actions.reRunWorkflow({ owner, repo, run_id: id })
  }

  async saveSecrets({ owner, name: repo }: RepositorySummary, secrets: Record<string, string>): Promise<void> {
    try {
      const { data: { key, key_id } } = await this.octokit.actions.getRepoPublicKey({ owner, repo })
      for (const [name, value] of Object.entries(secrets)) {
        await this.octokit.actions.createOrUpdateRepoSecret({
          owner, repo, secret_name: name, key_id, encrypted_value: await encryptSecret(value, key),
        })
      }
    } catch (error) {
      throw isMissingPermission(error) ? new CmsError('secrets-permission') : error
    }
  }

  async hasSecrets({ owner, name: repo }: RepositorySummary, names: string[]): Promise<boolean | null> {
    try {
      // One hundred is also the most that a repository can have.
      const { data } = await this.octokit.actions.listRepoSecrets({ owner, repo, per_page: 100 })
      return names.every((name) => data.secrets.some((secret) => secret.name === name))
    } catch (error) {
      if (isMissingPermission(error)) return null
      throw error
    }
  }

  async deleteSecrets({ owner, name: repo }: RepositorySummary, names: string[]): Promise<void> {
    for (const name of names) {
      await this.octokit.actions.deleteRepoSecret({ owner, repo, secret_name: name }).catch((error) => {
        if (error.status !== 404) throw error
      })
    }
  }

  async commit(
    repository: RepositorySummary, head: string | null, files: FileChange[], message: string,
  ): Promise<{ head: string; blobs: Record<string, string> }> {
    try {
      return await this.writeCommit(repository, head, files, message)
    } catch (error) {
      throw explainWriteFailure(error, files.some(({ path }) => path.startsWith('.github/workflows/')))
    }
  }

  private async writeCommit(
    { owner, name: repo, defaultBranch }: RepositorySummary,
    head: string | null, files: FileChange[], message: string,
  ): Promise<{ head: string; blobs: Record<string, string> }> {
    const parent = head ?? await this.createFirstCommit(owner, repo)
    const { data: { tree } } = await this.octokit.git.getCommit({ owner, repo, commit_sha: parent })
    const blobs: Record<string, string> = {}
    // Trees accept only text, so binary files are uploaded first. One at a time, to stay within GitHub's write limits.
    for (const { path, content } of files) {
      if (!(content instanceof Uint8Array)) continue
      const { data } = await this.octokit.git.createBlob({ owner, repo, content: encodeBase64(content), encoding: 'base64' })
      blobs[path] = data.sha
    }
    const { data: newTree } = await this.octokit.git.createTree({
      owner, repo, base_tree: tree.sha,
      tree: files.map(({ path, content }) => ({
        path, mode: '100644' as const, type: 'blob' as const,
        ...(typeof content === 'string' ? { content } : { sha: blobs[path] ?? null }),
      })),
    })
    const { data: commit } = await this.octokit.git.createCommit({ owner, repo, message, tree: newTree.sha, parents: [parent] })
    // Nothing is visible on the branch until this call, which GitHub refuses if the branch has moved.
    await this.octokit.git.updateRef({ owner, repo, ref: `heads/${defaultBranch}`, sha: commit.sha, force: false })
    return { head: commit.sha, blobs }
  }

  /** Git trees need an existing commit. A lone README keeps the repository eligible if the next step fails. */
  private async createFirstCommit(owner: string, repo: string): Promise<string> {
    const { data } = await this.octokit.repos.createOrUpdateFileContents({
      owner, repo, path: 'README.md', message: 'Create repository', content: btoa(`# ${repo}\n`),
    })
    if (!data.commit.sha) throw new CmsError('unknown', 'GitHub did not return the first commit')
    return data.commit.sha
  }

  /** GraphQL has no branch reference before the first commit, but REST still names the default branch. */
  private async readDefaultBranch(owner: string, repo: string): Promise<string> {
    return (await this.octokit.repos.get({ owner, repo })).data.default_branch
  }

  private async inspectBatch(repositories: RepositorySummary[]): Promise<(RepositoryInspection | null)[]> {
    const nodes = await this.octokit.graphql<{ nodes: (RepositoryNode | null)[] }>(
      `query($ids: [ID!]!) { nodes(ids: $ids) { ...RepositoryFields } } ${repositoryFields}`,
      { ids: repositories.map(({ nodeId }) => nodeId) },
    ).then((data) => data.nodes, (error: { data?: { nodes?: (RepositoryNode | null)[] } }) => {
      // GraphQL fails as a whole when one repository is inaccessible, but still returns the others.
      if (error.data?.nodes) return error.data.nodes
      // A temporary failure leaves only this batch unverified.
      if (toCmsError(error).code === 'unavailable') return repositories.map(() => null)
      throw error
    })
    return nodes.map((node, index) => node && hasContents(node)
      ? toInspection(node, node.defaultBranchRef?.name ?? repositories[index].defaultBranch)
      : null)
  }
}

// A missing tree on a non-empty repository means GitHub did not return it, not that it is empty.
function hasContents(node: RepositoryNode): boolean {
  return node.isEmpty || Boolean(node.root?.entries)
}

function toInspection(node: RepositoryNode, defaultBranch: string): RepositoryInspection {
  return {
    repository: {
      id: node.databaseId,
      nodeId: node.id,
      name: node.name,
      owner: node.owner.login,
      description: node.description,
      private: node.isPrivate,
      defaultBranch,
    },
    writable: !node.isArchived && ['ADMIN', 'MAINTAIN', 'WRITE'].includes(node.viewerPermission ?? ''),
    rootEntries: (node.root?.entries ?? []).map(({ name, type }) => ({ name, type: type === 'tree' ? 'directory' : 'file' })),
    config: node.config && { content: node.config.text ?? null },
    packageManifest: node.manifest?.text ?? null,
    adapterInstalled: node.adapter !== null,
  }
}

/** GitHub can also hide a missing permission behind "not found". */
function isMissingPermission(error: unknown): boolean {
  return ['forbidden', 'not-found'].includes(toCmsError(error).code)
}

function explainWriteFailure(error: unknown, includesWorkflow: boolean): unknown {
  const { code, message } = toCmsError(error)
  if (/protected branch|rule violations/i.test(message)) return new CmsError('protected-branch', message)
  // GitHub also hides a missing Workflows permission behind "not found".
  if (includesWorkflow && (code === 'forbidden' || code === 'not-found')) return new CmsError('workflow-permission', message)
  return error
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  // Long argument lists overflow the stack, so convert in chunks.
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000))
  }
  return btoa(binary)
}
