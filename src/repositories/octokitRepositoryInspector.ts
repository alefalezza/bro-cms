import type { Octokit } from '@octokit/rest'
import type { RepositoryInspection, RepositoryInspector, RepositorySummary } from './repositorySelection'

export class OctokitRepositoryInspector implements RepositoryInspector {
  private readonly octokit: Octokit

  constructor(octokit: Octokit) {
    this.octokit = octokit
  }

  async list(): Promise<RepositorySummary[]> {
    const { data } = await this.octokit.repos.listForAuthenticatedUser({ sort: 'updated', per_page: 100 })
    return data.map((repository) => ({
      id: repository.id,
      name: repository.name,
      owner: repository.owner.login,
      description: repository.description,
      private: repository.private,
      defaultBranch: repository.default_branch,
    }))
  }

  async inspect(repository: RepositorySummary): Promise<RepositoryInspection> {
    const rootEntries = await this.readRootEntries(repository)
    const config = await this.readConfig(repository)
    return { repository, rootEntries, config: config?.content ?? null, configPresent: config?.present ?? false }
  }

  async initialize(repository: RepositorySummary): Promise<void> {
    const content = JSON.stringify({
      version: '1.0.0',
      websiteName: repository.name,
      framework: 'astro',
      productionBranch: repository.defaultBranch,
    }, null, 2)
    await this.octokit.repos.createOrUpdateFileContents({
      owner: repository.owner,
      repo: repository.name,
      path: 'bro/config.json',
      message: 'Initialize Bro CMS',
      content: encodeBase64(content),
      branch: repository.defaultBranch,
    })
  }

  private async readRootEntries(repository: RepositorySummary): Promise<RepositoryInspection['rootEntries']> {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: repository.owner,
        repo: repository.name,
        path: '',
        ref: repository.defaultBranch,
      })
      if (!Array.isArray(data)) throw new Error('Repository root is not a directory')
      return data.map((entry) => ({ name: entry.name, type: entry.type === 'dir' ? 'directory' : 'file' }))
    } catch (error) {
      if (isNotFound(error)) return []
      throw error
    }
  }

  private async readConfig(repository: RepositorySummary): Promise<{ content: string | null; present: boolean } | null> {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: repository.owner,
        repo: repository.name,
        path: 'bro/config.json',
        ref: repository.defaultBranch,
      })
      if (Array.isArray(data) || data.type !== 'file') return { content: null, present: true }
      return { content: atob(data.content), present: true }
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
  }
}

function encodeBase64(content: string): string {
  return btoa(unescape(encodeURIComponent(content)))
}

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 404
}
