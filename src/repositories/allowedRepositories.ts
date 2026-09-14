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

export async function filterEligibleRepositories(
  repositories: GitHubRepository[],
  fetchConfig: typeof fetch = fetch,
): Promise<EligibleRepository[]> {
  const eligible = await Promise.all(
    repositories.map(async (repository) => {
      if (repository.size === 0) {
        return { ...repository, status: 'ready-to-initialize' as const }
      }

      try {
        const response = await fetchConfig(
          `https://raw.githubusercontent.com/${repository.owner.login}/${repository.name}/HEAD/bro.config.json`,
        )
        if (!response.ok) return null
        JSON.parse(await response.text())
        return { ...repository, status: 'configured' as const }
      } catch {
        return null
      }
    }),
  )

  return eligible.filter((repository): repository is EligibleRepository => repository !== null)
}
