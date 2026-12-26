import { describe, expect, it, vi } from 'vitest'
import type { RepositoryInspection, RepositoryInspector } from '../repositories/repositorySelection'
import { createInspector } from '../test/fakeSite'
import { SiteActivation } from './siteActivation'

const inspection: RepositoryInspection = {
  repository: { id: 1, nodeId: 'R_1', name: 'site', owner: 'owner', description: null, private: false, defaultBranch: 'main' },
  writable: true, rootEntries: [{ name: 'astro.config.mjs', type: 'file' }], config: null, packageManifest: null, adapterInstalled: false,
}

function setup() {
  const tree = { head: 'reviewed', files: ['astro.config.mjs', 'src/pages/index.astro'], blobs: {} }
  const commit = vi.fn<RepositoryInspector['commit']>(async () => ({ head: 'activated', blobs: {} }))
  const inspector = createInspector({ inspect: async () => inspection, readTree: async () => ({ ...tree }), commit })
  return { activation: new SiteActivation(inspector), tree, commit }
}

describe('site activation', () => {
  it('commits exactly the previewed files on the reviewed commit', async () => {
    const { activation, commit } = setup()
    const preview = await activation.preview('owner', 'site')
    const site = await activation.activate('owner', 'site', { ...preview.options, websiteName: ' Caffè ' }, preview.head)

    expect(site).toMatchObject({ status: 'configured', websiteName: 'Caffè' })
    expect(commit).toHaveBeenCalledOnce()
    const [, head, files] = commit.mock.calls[0]
    expect(head).toBe('reviewed')
    expect(files.map(({ path }) => path)).toEqual(preview.files)
  })

  it('writes nothing when the branch changed after the preview', async () => {
    const { activation, tree, commit } = setup()
    const preview = await activation.preview('owner', 'site')
    tree.head = 'newer'

    await expect(activation.activate('owner', 'site', preview.options, preview.head)).rejects.toMatchObject({ code: 'conflict' })
    expect(commit).not.toHaveBeenCalled()
    // Retrying with the same choices must show the new state, not the old preview.
    await expect(activation.preview('owner', 'site', preview.options)).resolves.toMatchObject({ head: 'newer' })
  })

  it('writes nothing while a problem is unresolved', async () => {
    const { activation, commit } = setup()
    const preview = await activation.preview('owner', 'site')

    await expect(activation.activate('owner', 'site', { ...preview.options, websiteName: '' }, preview.head))
      .rejects.toMatchObject({ code: 'not-eligible' })
    expect(commit).not.toHaveBeenCalled()
  })
})
