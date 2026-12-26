import { Octokit } from '@octokit/rest'
import type { ActivationOptions } from '../activation/activationPlan'
import { SiteActivation, type ActivationPreview } from '../activation/siteActivation'
import { CmsError, toCmsError } from '../cmsError'
import type { ContentAction, ContentView, Deployment, ImageData } from '../content/contentView'
import type { PreviewFiles } from '../preview/previewFiles'
import { ContentWorkspace } from '../content/contentWorkspace'
import { IndexedDbDraftStore, type DraftStore } from '../content/draftStore'
import { OctokitRepositoryInspector } from './octokitRepositoryInspector'
import {
  listSites, openSite, type ListedSite, type RepositoryInspector, type Site,
} from './repositorySelection'

interface Session { inspector: RepositoryInspector; activation: SiteActivation; content: ContentWorkspace }

export class RepositoryApplication {
  private session: Session | null = null
  private readonly drafts: DraftStore
  private readonly createInspector: (token: string) => RepositoryInspector

  constructor(
    createInspector: (token: string) => RepositoryInspector = createOctokitInspector,
    drafts: DraftStore = new IndexedDbDraftStore(),
  ) {
    this.createInspector = createInspector
    this.drafts = drafts
  }

  setToken(token: string): void {
    const inspector = this.createInspector(token)
    this.session = { inspector, activation: new SiteActivation(inspector), content: new ContentWorkspace(inspector, this.drafts) }
  }

  clear(): void {
    this.session = null
  }

  listSites(): Promise<ListedSite[]> {
    return this.run(({ inspector }) => listSites(inspector))
  }

  openSite(owner: string, name: string): Promise<Site> {
    return this.run(({ inspector }) => openSite(inspector, owner, name))
  }

  previewActivation(owner: string, name: string, options?: ActivationOptions): Promise<ActivationPreview> {
    return this.run(({ activation }) => activation.preview(owner, name, options))
  }

  activateSite(owner: string, name: string, options: ActivationOptions, reviewedHead: string | null): Promise<Site> {
    return this.run(({ activation }) => activation.activate(owner, name, options, reviewedHead))
  }

  content(owner: string, name: string, action: ContentAction): Promise<ContentView> {
    return this.run(({ content }) => content.execute(owner, name, action))
  }

  readAsset(owner: string, name: string, address: string): Promise<ImageData> {
    return this.run(({ content }) => content.readAsset(owner, name, address))
  }

  readPreviewFiles(owner: string, name: string): Promise<PreviewFiles> {
    return this.run(({ content }) => content.readPreviewFiles(owner, name))
  }

  readDeployment(owner: string, name: string): Promise<Deployment> {
    return this.run(({ content }) => content.readDeployment(owner, name))
  }

  restartDeployment(owner: string, name: string, runId: number): Promise<void> {
    return this.run(({ content }) => content.restartDeployment(owner, name, runId))
  }

  hasCredentials(owner: string, name: string): Promise<boolean | null> {
    return this.run(({ content }) => content.hasCredentials(owner, name))
  }

  countDrafts(): Promise<number> {
    return this.run(({ content }) => content.countDrafts())
  }

  private async run<T>(operation: (session: Session) => Promise<T>): Promise<T> {
    if (!this.session) throw new CmsError('unauthorized', 'GitHub session is not initialized')
    try {
      return await operation(this.session)
    } catch (error) {
      throw toCmsError(error)
    }
  }
}

function createOctokitInspector(token: string): RepositoryInspector {
  return new OctokitRepositoryInspector(new Octokit({
    auth: token,
    // GitHub responses are browser-cacheable for 60 seconds; Refresh must show the current state.
    request: { fetch: (url: string, options: RequestInit) => fetch(url, { ...options, cache: 'no-store' }) },
  }))
}
