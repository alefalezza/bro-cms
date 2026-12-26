import { pagesWorkflow, projectCommands } from '../activation/pagesWorkflow'
import { siteFile } from '../activation/siteFiles'
import { CmsError } from '../cmsError'
import { gitBlobId } from '../repositories/gitBlob'
import type { FileChange, RepositoryInspector, RepositorySummary, RepositoryTree } from '../repositories/repositorySelection'
import { findFtpProblems, readFtpSettings, writeFtpSettings, type FtpDeployment } from './ftpSettings'
import { ftpScript, ftpSecrets, ftpServerSecret, ftpWorkflow } from './ftpWorkflow'

export const configPath = 'bro/config.json'
export const deployWorkflow = '.github/workflows/bro-deploy.yml'

export interface Project {
  repository: RepositorySummary
  tree: RepositoryTree
  packageManifest: string | null
  /** Text of `bro/config.json`. */
  config: string
}

export interface Destination {
  /** Null means GitHub Pages; `invalid` means settings that a developer has to correct or the User to replace. */
  settings: FtpDeployment | null | 'invalid'
  /** `missing` when developers publish the Site in their own way; `custom` when they changed the workflow of Bro. */
  workflow: 'bro' | 'custom' | 'missing'
  /** The build script cannot receive the address of the Site, so a developer must check it. */
  customBuild: boolean
}

export interface DestinationChange {
  /** Null chooses GitHub Pages. */
  settings: FtpDeployment | null
  /** Null keeps the saved ones. */
  credentials: { username: string; password: string } | null
  /** The User has entered the credentials in the settings of the repository. */
  areCredentialsOnGitHub?: boolean
  /** Confirms that a workflow changed by a developer can be replaced. */
  replaceWorkflow?: boolean
}

export async function readDestination(project: Project): Promise<Destination> {
  const { tree, packageManifest, config } = project
  const workflow = tree.blobs[deployWorkflow]
  return {
    settings: readFtpSettings(config),
    workflow: workflow === undefined ? 'missing' : await isGenerated(project, workflow) ? 'bro' : 'custom',
    customBuild: !projectCommands(new Set(tree.files), packageManifest).receivesAddress,
  }
}

export interface DestinationResult {
  /** Written files and new commit; null when no file had to change. */
  commit: { head: string; files: FileChange[] } | null
  /** The token cannot delete the credentials that are no longer needed. */
  areSecretsLeft: boolean
}

/** Saves the credentials and the settings. */
export async function changeDestination(
  inspector: RepositoryInspector, project: Project, change: DestinationChange,
): Promise<DestinationResult> {
  const { settings, credentials } = change
  if (settings && findFtpProblems(settings).length > 0) throw new CmsError('destination-invalid')
  const current = await readDestination(project)
  if (current.workflow === 'custom' && !change.replaceWorkflow) throw new CmsError('workflow-changed')
  // The saved credentials belong to one server: sending them to another would reveal them.
  const isSameServer = typeof current.settings === 'object' && current.settings?.server === settings?.server
  if (settings && !credentials && !isSameServer && !change.areCredentialsOnGitHub) throw new CmsError('credentials-required')

  // Without the credentials, the commit would start a deployment that fails.
  if (settings && credentials) {
    await inspector.saveSecrets(project.repository, {
      // First, so that a failure before the others never leaves them with the wrong server.
      [ftpServerSecret]: settings.server, [ftpSecrets.username]: credentials.username, [ftpSecrets.password]: credentials.password,
    })
  }
  const files = await planFiles(project, settings)
  const commit = files.length === 0 ? null : await inspector.commit(
    project.repository, project.tree.head, files, settings ? 'Publish the site through FTP' : 'Publish the site to GitHub Pages',
  )
  // The destination has already changed: credentials that cannot be deleted are not a failure of the change.
  // The server goes last, because the others must not remain without it.
  const areDeleted = settings !== null
    || await inspector.deleteSecrets(project.repository, [...Object.values(ftpSecrets), ftpServerSecret]).then(() => true, () => false)
  return { commit: commit && { head: commit.head, files }, areSecretsLeft: !areDeleted && current.settings !== null }
}

/** Files that differ from what the destination needs. */
async function planFiles({ repository, tree, packageManifest, config }: Project, settings: FtpDeployment | null): Promise<FileChange[]> {
  const commands = projectCommands(new Set(tree.files), packageManifest)
  const createWorkflow = settings ? ftpWorkflow : pagesWorkflow
  const files: FileChange[] = [
    { path: configPath, content: writeFtpSettings(config, settings) },
    { path: deployWorkflow, content: createWorkflow(repository.defaultBranch, commands) },
    { path: ftpScript, content: settings ? siteFile(ftpScript) : null },
  ]
  const isUnchanged = await Promise.all(files.map(async ({ path, content }) => {
    // The format chosen by a developer is not a difference.
    if (path === configPath) return JSON.stringify(JSON.parse(config)) === JSON.stringify(JSON.parse(content as string))
    return tree.blobs[path] === (content === null ? undefined : await gitBlobId(content))
  }))
  return files.filter((_file, index) => !isUnchanged[index])
}

/** Whether Bro generated the workflow, also for a package manager or a build script that the project no longer uses. */
async function isGenerated({ repository, packageManifest }: Project, blob: string): Promise<boolean> {
  const locks = [[], ['package-lock.json'], ['pnpm-lock.yaml'], ['yarn.lock'], ['bun.lock']]
  const manifests = [packageManifest, null, '{"scripts":{"build":"astro build"}}']
  const workflows = locks.flatMap((lock) => manifests.flatMap((manifest) => {
    const commands = projectCommands(new Set(lock), manifest)
    return [pagesWorkflow(repository.defaultBranch, commands), ftpWorkflow(repository.defaultBranch, commands)]
  }))
  return (await Promise.all([...new Set(workflows)].map(gitBlobId))).includes(blob)
}
