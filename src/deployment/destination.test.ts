import { describe, expect, it } from 'vitest'
import { pagesWorkflow, projectCommands } from '../activation/pagesWorkflow'
import type { ContentAction } from '../content/contentView'
import { createFakeSite, page } from '../test/fakeSite'
import type { DestinationChange } from './destination'
import type { FtpDeployment } from './ftpSettings'
import { ftpWorkflow } from './ftpWorkflow'

const config = 'bro/config.json'
const script = 'bro/deploy/ftp.mjs'
const workflow = '.github/workflows/bro-deploy.yml'
const settings: FtpDeployment = {
  kind: 'ftp', protocol: 'ftps', server: 'ftp.example.com', port: 21, directory: '/www/', siteUrl: 'https://www.example.com/',
}
const credentials = { username: 'user', password: 'p4ss-w0rd' }
const installed = {
  [config]: '{\n  "version": "1.0.0",\n  "websiteName": "Site",\n  "framework": "astro",\n  "theme": "dark"\n}\n',
  [workflow]: pagesWorkflow('main', projectCommands(new Set(), null)),
}

function setup(files: Record<string, string> = installed) {
  const site = createFakeSite(files)
  const workspace = site.open()
  const run = (action: ContentAction) => workspace.execute('owner', 'site', action)
  return {
    ...site, run, workspace,
    change: (change: Partial<DestinationChange>) => run({ type: 'change-destination', change: { settings, credentials: null, ...change } }),
  }
}

describe('Destination', () => {
  it('changes to FTP in one commit that leaves the drafts unpublished', async () => {
    const { run, change, commits, files, state, workspace } = setup()
    await run({ type: 'create-page', slug: 'bozza', title: 'Bozza' })
    const view = await change({ credentials })

    expect(commits.map((commit) => commit.files.map(({ path }) => path))).toEqual([[config, workflow, script]])
    expect(JSON.parse(files[config])).toMatchObject({ theme: 'dark', deployment: settings })
    expect(JSON.stringify(commits)).not.toContain(credentials.password)
    expect(state.secrets).toEqual({ BRO_FTP_SERVER: 'ftp.example.com', BRO_FTP_USERNAME: 'user', BRO_FTP_PASSWORD: 'p4ss-w0rd' })
    expect(view).toMatchObject({ destination: { settings, workflow: 'bro' }, changes: [{ name: 'Bozza' }] })
    await expect(workspace.readDeployment('owner', 'site')).resolves.toMatchObject({ destination: 'ftp', siteUrl: settings.siteUrl })
  })

  it('returns to GitHub Pages without leaving settings, script, or credentials', async () => {
    const { change, files, state } = setup()
    const before = { ...files }
    await change({ credentials })
    await change({ settings: null })

    expect(files).toEqual(before)
    expect(state.secrets).toEqual({})
  })

  it('commits nothing when GitHub refuses the credentials, unless the User has saved them there', async () => {
    const { change, commits, state } = setup()
    state.secrets = null
    await expect(change({ credentials })).rejects.toMatchObject({ code: 'secrets-permission' })
    expect(commits).toEqual([])

    await change({ areCredentialsOnGitHub: true })
    expect(commits).toHaveLength(1)
  })

  it('tells when the token cannot delete the credentials after a return to GitHub Pages', async () => {
    const { change, state, inspector } = setup()
    await change({ credentials })
    state.secrets = null
    inspector.deleteSecrets = async () => { throw { status: 403 } }

    expect(await change({ settings: null })).toMatchObject({ areSecretsLeft: true, destination: { settings: null } })
  })

  it('leaves the credentials bound to their server when the commit fails', async () => {
    const { change, state, files } = setup()
    await change({ credentials })
    state.rejection = new Error('Protected branch')
    await expect(change({ settings: { ...settings, server: 'other.example.com' }, credentials })).rejects.toThrow()

    // The upload script refuses credentials whose server is not the configured one.
    expect([state.secrets?.BRO_FTP_SERVER, JSON.parse(files[config]).deployment.server]).toEqual(['other.example.com', 'ftp.example.com'])
  })

  it('needs the credentials again only when the server changes', async () => {
    const { change, commits } = setup()
    await expect(change({})).rejects.toMatchObject({ code: 'credentials-required' })
    await change({ credentials })
    await change({ settings: { ...settings, directory: '/altro/' } })
    expect(commits[1].files.map(({ path }) => path)).toEqual([config])

    await expect(change({ settings: { ...settings, server: 'other.example.com' } })).rejects.toMatchObject({ code: 'credentials-required' })
  })

  it('replaces a workflow changed by a developer only after confirmation', async () => {
    const { change, commits, state } = setup({ ...installed, [workflow]: 'custom' })
    await expect(change({ credentials })).rejects.toMatchObject({ code: 'workflow-changed' })
    expect([commits, state.secrets]).toEqual([[], {}])

    expect((await change({ credentials, replaceWorkflow: true })).destination.workflow).toBe('bro')
  })

  it('recognizes its workflow after the project gets a lock file', async () => {
    const { run } = setup({ ...installed, 'package-lock.json': '{}' })

    expect((await run({ type: 'open' })).destination).toMatchObject({ settings: null, workflow: 'bro' })
  })

  it('can replace invalid settings, which leave the content editable', async () => {
    const { run, change } = setup({
      ...installed, [config]: '{"version":"1.0.0","websiteName":"Site","framework":"astro","deployment":{"kind":"ftp"}}', 'bro/pages/a.json': page('A'),
    })
    expect(await run({ type: 'open' })).toMatchObject({ destination: { settings: 'invalid' }, pages: [{ title: 'A' }] })

    expect((await change({ credentials })).destination.settings).toEqual(settings)
  })
})

describe('FTP workflow', () => {
  const text = ftpWorkflow('main', projectCommands(new Set(['pnpm-lock.yaml']), '{"scripts":{"build":"astro build"}}'))
  const steps = text.split('\n      - ')

  it('gives the credentials only to the upload, on a machine that does not run the build', () => {
    const [build, deploy] = text.split('\n  deploy:\n')
    expect(build).toContain('pnpm run build')
    expect(build).not.toContain('secrets.')
    expect(deploy).not.toContain('pnpm')
    expect(deploy.split('\n      - ').filter((step) => step.includes('secrets.'))).toEqual([expect.stringContaining('ftp.mjs upload dist')])
  })

  it('builds with the package manager of the project and the address of the Site', () => {
    expect(steps.find((step) => step.includes('SITE_ORIGIN:'))).toContain('run: pnpm run build --site "$SITE_ORIGIN" --base "$SITE_BASE/"')
    expect(text).toContain('steps.site.outputs.base_path')
  })
})
