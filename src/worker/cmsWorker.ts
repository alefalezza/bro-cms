/// <reference lib="webworker" />

import { toCmsError } from '../cmsError'
import { RepositoryApplication } from '../repositories/repositoryApplication'
import type { WorkerRequest, WorkerResponse } from './cmsClient'

const application = new RepositoryApplication()

function execute(request: WorkerRequest): unknown {
  switch (request.command) {
    case 'setToken': return application.setToken(request.token)
    case 'listSites': return application.listSites()
    case 'openSite': return application.openSite(request.owner, request.name)
    case 'previewActivation': return application.previewActivation(request.owner, request.name, request.options)
    case 'activateSite':
      return application.activateSite(request.owner, request.name, request.options, request.reviewedHead)
    case 'content': return application.content(request.owner, request.name, request.action)
    case 'readAsset': return application.readAsset(request.owner, request.name, request.address)
    case 'readPreviewFiles': return application.readPreviewFiles(request.owner, request.name)
    case 'readDeployment': return application.readDeployment(request.owner, request.name)
    case 'hasCredentials': return application.hasCredentials(request.owner, request.name)
    case 'restartDeployment': return application.restartDeployment(request.owner, request.name, request.runId)
    case 'countDrafts': return application.countDrafts()
    case 'clear': return application.clear()
  }
}

self.onmessage = async ({ data }: MessageEvent<WorkerRequest & { id: number }>) => {
  let response: WorkerResponse
  try {
    response = { id: data.id, result: await execute(data) }
  } catch (cause) {
    const { code, message } = toCmsError(cause)
    response = { id: data.id, error: { code, message } }
  }
  self.postMessage(response)
}
