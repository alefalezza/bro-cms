import { Octokit } from '@octokit/rest'
import { OctokitRepositoryInspector } from './octokitRepositoryInspector'
import {
  initializeRepository,
  listEligibleRepositories,
  selectRepository,
  type EligibleRepository,
  type RepositoryInspector,
  type RepositorySummary,
} from './repositorySelection'

export type SelectionOutcome =
  | { kind: 'site'; repository: EligibleRepository }
  | { kind: 'setup'; repository: EligibleRepository }
  | { kind: 'unavailable' }

export class RepositoryApplication {
  private inspector: RepositoryInspector | null = null
  private readonly createInspector: (token: string) => RepositoryInspector

  constructor(createInspector: (token: string) => RepositoryInspector = (token) =>
    new OctokitRepositoryInspector(new Octokit({ auth: token }))) {
    this.createInspector = createInspector
  }

  setToken(token: string): void {
    this.inspector = this.createInspector(token)
  }

  clear(): void {
    this.inspector = null
  }

  async listRepositories(): Promise<EligibleRepository[]> {
    return listEligibleRepositories(this.requireInspector())
  }

  async select(repository: RepositorySummary): Promise<SelectionOutcome> {
    const selected = await selectRepository(this.requireInspector(), repository)
    if (!selected) return { kind: 'unavailable' }
    return selected.status === 'configured'
      ? { kind: 'site', repository: selected }
      : { kind: 'setup', repository: selected }
  }

  async initialize(repository: RepositorySummary): Promise<void> {
    await initializeRepository(this.requireInspector(), repository)
  }

  private requireInspector(): RepositoryInspector {
    if (!this.inspector) throw new Error('GitHub session is not initialized')
    return this.inspector
  }
}
