import { describe, expect, it } from 'vitest'
import { RepositoryApplication } from './repositoryApplication'
import { createInspector } from '../test/fakeSite'

const inspector = createInspector({ list: async () => { throw { status: 503 } } })

describe('repository application API', () => {
  it('reports provider failures instead of an empty list', async () => {
    const application = new RepositoryApplication(() => inspector)
    application.setToken('token')

    await expect(application.listSites()).rejects.toMatchObject({ code: 'unavailable' })
  })

  it('refuses to work after the session is cleared', async () => {
    const application = new RepositoryApplication(() => inspector)
    application.setToken('token')
    application.clear()

    await expect(application.openSite('owner', 'site')).rejects.toMatchObject({ code: 'unauthorized' })
  })
})
