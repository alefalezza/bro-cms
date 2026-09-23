/// <reference lib="webworker" />

import { RepositoryApplication } from '../repositories/repositoryApplication'
import type { RepositorySummary } from '../repositories/repositorySelection'

const application = new RepositoryApplication()

type Request =
  | { id: number; command: 'setToken'; token: string }
  | { id: number; command: 'listRepositories' }
  | { id: number; command: 'select'; repository: RepositorySummary }
  | { id: number; command: 'initialize'; repository: RepositorySummary }
  | { id: number; command: 'clear' }

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    let result: unknown
    switch (data.command) {
      case 'setToken': application.setToken(data.token); break
      case 'listRepositories': result = await application.listRepositories(); break
      case 'select': result = await application.select(data.repository); break
      case 'initialize': await application.initialize(data.repository); break
      case 'clear': application.clear(); break
    }
    self.postMessage({ id: data.id, result })
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : 'Unknown error' })
  }
}
