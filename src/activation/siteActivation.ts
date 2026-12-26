import { CmsError } from '../cmsError'
import { classifyRepository, isAstroProject, type RepositoryInspector, type Site } from '../repositories/repositorySelection'
import {
  defaultOptions, planActivation, type ActivationOptions, type ActivationPlan, type RepositorySnapshot,
} from './activationPlan'

/** What the interface shows before activation. File contents stay in the Worker. */
export interface ActivationPreview extends Omit<ActivationPlan, 'files'> {
  head: string | null
  branch: string
  files: string[]
  options: ActivationOptions
}

/** Previews and performs the activation of one repository at a time. */
export class SiteActivation {
  private snapshot: RepositorySnapshot | null = null
  private readonly inspector: RepositoryInspector

  constructor(inspector: RepositoryInspector) {
    this.inspector = inspector
  }

  /** Without options, rereads GitHub and proposes defaults. With options, updates the current preview, if any. */
  async preview(owner: string, name: string, options?: ActivationOptions): Promise<ActivationPreview> {
    const { repository } = this.snapshot ?? {}
    if (!options || !this.snapshot || repository?.owner !== owner || repository.name !== name) {
      this.snapshot = await this.read(owner, name)
    }
    const chosen = options ?? defaultOptions(this.snapshot)
    const { files, ...plan } = planActivation(this.snapshot, chosen)
    return {
      ...plan, options: chosen, files: files.map(({ path }) => path),
      head: this.snapshot.head, branch: this.snapshot.repository.defaultBranch,
    }
  }

  /** Writes only if the branch is still at the commit shown in the preview. */
  async activate(owner: string, name: string, options: ActivationOptions, reviewedHead: string | null): Promise<Site> {
    // Whatever the outcome, the next preview must reread the repository.
    this.snapshot = null
    const snapshot = await this.read(owner, name)
    if (snapshot.head !== reviewedHead) throw new CmsError('conflict')
    const { files, problems } = planActivation(snapshot, options)
    if (problems.length > 0) throw new CmsError('not-eligible')
    await this.inspector.commit(snapshot.repository, snapshot.head, files, 'Install Bro CMS')
    return { ...snapshot.repository, status: 'configured', websiteName: snapshot.configured?.websiteName ?? options.websiteName.trim() }
  }

  private async read(owner: string, name: string): Promise<RepositorySnapshot> {
    const inspection = await this.inspector.inspect(owner, name)
    const site = classifyRepository(inspection)
    if (site.status === 'configured' || site.status === 'incompatible') throw new CmsError('not-eligible')
    return {
      ...await this.inspector.readTree(inspection.repository),
      repository: inspection.repository,
      packageManifest: inspection.packageManifest,
      isAstroProject: isAstroProject(inspection.rootEntries, inspection.packageManifest),
      configured: site.status === 'incomplete' ? { websiteName: site.websiteName, pagesPrefix: site.pagesPrefix ?? '' } : null,
    }
  }
}
