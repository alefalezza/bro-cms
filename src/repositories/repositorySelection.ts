import { parseBroConfig } from './broConfig'

export interface RepositorySummary {
  id: number
  name: string
  owner: string
  description: string | null
  private: boolean
  defaultBranch: string
}

export interface RepositoryInspection {
  repository: RepositorySummary
  rootEntries: { name: string; type: 'file' | 'directory' }[]
  config: string | null
  configPresent?: boolean
}

export type EligibleRepository = RepositorySummary & {
  status: 'configured' | 'ready-to-initialize'
}

export interface RepositoryInspector {
  list(): Promise<RepositorySummary[]>
  inspect(repository: RepositorySummary): Promise<RepositoryInspection>
  initialize(repository: RepositorySummary): Promise<void>
}

export function classifyRepository(inspection: RepositoryInspection): EligibleRepository | null {
  if (inspection.config !== null || inspection.configPresent) {
    if (inspection.config !== null && parseBroConfig(inspection.config)) {
      return { ...inspection.repository, status: 'configured' }
    }
    return null
  }

  if (inspection.rootEntries.length === 0 || isReadmeOnly(inspection.rootEntries)) {
    return { ...inspection.repository, status: 'ready-to-initialize' }
  }

  return null
}

export async function listEligibleRepositories(inspector: RepositoryInspector): Promise<EligibleRepository[]> {
  const repositories = await inspector.list()
  const eligible = await Promise.all(repositories.map(async (repository) => {
    try {
      return classifyRepository(await inspector.inspect(repository))
    } catch {
      return null
    }
  }))
  return eligible.filter((repository): repository is EligibleRepository => repository !== null)
}

export async function initializeRepository(
  inspector: RepositoryInspector,
  repository: RepositorySummary,
): Promise<void> {
  if (!hasUsableRepositoryMetadata(repository)) throw new Error('Repository metadata is invalid')
  const eligible = await selectRepository(inspector, repository)
  if (!eligible || eligible.status !== 'ready-to-initialize') throw new Error('Repository is no longer eligible for initialization')
  if (eligible.id !== repository.id || eligible.owner !== repository.owner || eligible.name !== repository.name) {
    throw new Error('Repository identity changed during revalidation')
  }
  if (!hasUsableRepositoryMetadata(eligible)) throw new Error('Repository metadata is invalid')
  await inspector.initialize(eligible)
}

function hasUsableRepositoryMetadata(repository: RepositorySummary): boolean {
  return Number.isInteger(repository.id) && repository.id > 0
    && repository.owner.trim().length > 0
    && repository.name.trim().length > 0
    && repository.defaultBranch.trim().length > 0
}

export async function selectRepository(
  inspector: RepositoryInspector,
  repository: RepositorySummary,
): Promise<EligibleRepository | null> {
  try {
    return classifyRepository(await inspector.inspect(repository))
  } catch {
    return null
  }
}

function isReadmeOnly(entries: RepositoryInspection['rootEntries']): boolean {
  return entries.length === 1 && entries[0].type === 'file' && entries[0].name.toLowerCase() === 'readme.md'
}
