import { parseBroConfig } from './broConfig'

export interface RepositorySummary {
  id: number
  /** GitHub GraphQL identifier, used to inspect many repositories in one request. */
  nodeId: string
  name: string
  owner: string
  description: string | null
  private: boolean
  defaultBranch: string
}

export interface RepositoryInspection {
  repository: RepositorySummary
  writable: boolean
  rootEntries: { name: string; type: 'file' | 'directory' }[]
  /** `content` is null when the path exists but is not a readable text file. */
  config: { content: string | null } | null
  packageManifest: string | null
  /** Whether the files that turn Bro content into Astro pages are installed. */
  adapterInstalled: boolean
}

export type IncompatibilityReason = 'read-only' | 'invalid-config' | 'not-astro'

export type SiteStatus =
  | { status: 'configured'; websiteName: string; pagesPrefix?: string }
  /** Configured, but without the adapter that publishes Bro content. */
  | { status: 'incomplete'; websiteName: string; pagesPrefix?: string }
  /** Existing Astro project that has not opted in to Bro yet. */
  | { status: 'adoptable' }
  | { status: 'ready-to-initialize' }
  | { status: 'incompatible'; reason: IncompatibilityReason }

export type Site = RepositorySummary & SiteStatus
/** A listed repository can be `unverified` when GitHub did not return its contents. */
export type ListedSite = Site | (RepositorySummary & { status: 'unverified' })

/** Null content deletes the file. */
export interface FileChange { path: string; content: string | Uint8Array | null }

export interface RepositoryTree {
  head: string | null
  files: string[]
  /** Git identifier of each file, needed to download it. */
  blobs: Record<string, string>
}

export interface WorkflowRun {
  id: number
  url: string
  /** Workflow file that started the run. */
  workflow: string
  state: 'waiting' | 'running' | 'succeeded' | 'failed'
}

export interface RepositoryInspector {
  list(): Promise<RepositorySummary[]>
  /** Results follow the input order; null marks a repository GitHub could not return. */
  inspectAll(repositories: RepositorySummary[]): Promise<(RepositoryInspection | null)[]>
  inspect(owner: string, name: string): Promise<RepositoryInspection>
  /** Reads every file path at the current head of the default branch. */
  readTree(repository: RepositorySummary): Promise<RepositoryTree>
  /** Text of the Bro content files in a tree, at any depth. */
  readContent(repository: RepositorySummary, tree: RepositoryTree): Promise<Map<string, string>>
  /** Text of several files in few requests; null for binary or very large files. */
  readTexts(repository: RepositorySummary, blobs: string[]): Promise<(string | null)[]>
  readBlob(repository: RepositorySummary, blob: string): Promise<Uint8Array>
  /** Writes files in one commit on top of `head` and returns it; fails if the branch has moved. */
  commit(repository: RepositorySummary, head: string | null, files: FileChange[], message: string): Promise<{ head: string; blobs: Record<string, string> }>
  listRuns(repository: RepositorySummary, head: string): Promise<WorkflowRun[]>
  restartRun(repository: RepositorySummary, id: number): Promise<void>
  /** Saves values, by name, that only the workflows of the repository can read. */
  saveSecrets(repository: RepositorySummary, secrets: Record<string, string>): Promise<void>
  /** Whether all the names exist; null when the token cannot tell. */
  hasSecrets(repository: RepositorySummary, names: string[]): Promise<boolean | null>
  /** Missing names are not a failure. */
  deleteSecrets(repository: RepositorySummary, names: string[]): Promise<void>
}

export function classifyRepository(inspection: RepositoryInspection): Site {
  return { ...inspection.repository, ...siteStatus(inspection) }
}

function siteStatus({ writable, config, rootEntries, packageManifest, adapterInstalled }: RepositoryInspection): SiteStatus {
  if (!writable) return { status: 'incompatible', reason: 'read-only' }
  if (config) {
    const parsed = config.content === null ? null : parseBroConfig(config.content)
    return parsed
      ? { status: adapterInstalled ? 'configured' : 'incomplete', websiteName: parsed.websiteName, pagesPrefix: parsed.pagesPrefix }
      : { status: 'incompatible', reason: 'invalid-config' }
  }
  if (rootEntries.length === 0 || isReadmeOnly(rootEntries)) return { status: 'ready-to-initialize' }
  if (isAstroProject(rootEntries, packageManifest)) return { status: 'adoptable' }
  return { status: 'incompatible', reason: 'not-astro' }
}

export async function listSites(inspector: RepositoryInspector): Promise<ListedSite[]> {
  const repositories = await inspector.list()
  const inspections = await inspector.inspectAll(repositories)
  return repositories.map((repository, index) => {
    const inspection = inspections[index]
    return inspection ? classifyRepository(inspection) : { ...repository, status: 'unverified' }
  })
}

export async function openSite(inspector: RepositoryInspector, owner: string, name: string): Promise<Site> {
  return classifyRepository(await inspector.inspect(owner, name))
}

function isReadmeOnly(entries: RepositoryInspection['rootEntries']): boolean {
  return entries.length === 1 && entries[0].type === 'file' && entries[0].name.toLowerCase() === 'readme.md'
}

export function isAstroProject(entries: RepositoryInspection['rootEntries'], packageManifest: string | null): boolean {
  if (entries.some(({ name, type }) => type === 'file' && /^astro\.config\.(mjs|js|ts|mts|cjs|cts)$/.test(name))) return true
  try {
    const manifest = JSON.parse(packageManifest ?? 'null')
    return Boolean(manifest?.dependencies?.astro ?? manifest?.devDependencies?.astro)
  } catch {
    return false
  }
}
