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
