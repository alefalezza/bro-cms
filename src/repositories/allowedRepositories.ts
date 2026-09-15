export interface GitHubRepository {
  id: number
  name: string
  owner: { login: string }
  description: string | null
  private: boolean
  size: number
}

export type EligibleRepository = GitHubRepository & {
  status: 'configured' | 'ready-to-initialize'
}

export interface BroConfigReader {
  readConfig(owner: string, repository: string): Promise<string>
}

export async function filterEligibleRepositories(
  repositories: GitHubRepository[],
  configReader: BroConfigReader,
): Promise<EligibleRepository[]> {
  const eligible = await Promise.all(
    repositories.map(async (repository) => {
      if (repository.size === 0) {
        return { ...repository, status: 'ready-to-initialize' as const }
      }

      try {
        JSON.parse(await configReader.readConfig(repository.owner.login, repository.name))
        return { ...repository, status: 'configured' as const }
      } catch {
        return null
      }
    }),
  )

  return eligible.filter((repository): repository is EligibleRepository => repository !== null)
}
