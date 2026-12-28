import {
  parseNavigation, parsePage, parseSiteDefinition, type Menu, type PageDocument, type SiteDefinition,
} from '../../site/bro/astro/contract'
import {
  checkTranslations, findTranslationConflicts, isLanguageCode, languageOf, parseLanguages, type LanguageSettings,
} from '../../site/bro/astro/languages'
import { addressKey, findRedirectProblems, parseRedirects, readRedirects, type Redirect } from '../../site/bro/astro/redirects-contract'
import { siteFile } from '../activation/siteFiles'
import { CmsError } from '../cmsError'
import { changeDestination, configPath, deployWorkflow, readDestination, type Destination, type DestinationChange } from '../deployment/destination'
import { ftpSecrets } from '../deployment/ftpWorkflow'
import { gitBlobId } from '../repositories/gitBlob'
import {
  classifyRepository, type FileChange, type RepositoryInspector, type RepositorySummary, type RepositoryTree,
} from '../repositories/repositorySelection'
import { sourceAssetPrefix } from '../preview/moduleResolution'
import { collectPreviewFiles, type PreviewFiles } from '../preview/previewFiles'
import { adapterVersions, findAdapterUpdates, type AdapterUpdate } from './adapterVersions'
import { describeLayout, layoutPath, type BroLayout } from './broLayout'
import type { ContentAction, ContentChange, ContentView, Deployment, ImageData, PageView } from './contentView'
import type { Draft, DraftStore } from './draftStore'
import { readLanguageSettings, writeLanguageSettings } from './languageSettings'
import { countMenuProblems, findMenuConflicts, followPagesInMenus, restoreMenuItems } from './menuTree'
import { findPageProblems, isValidSlug, newPage, pageAddress, readPageDocument, slugify, type PageProblem } from './pageDocument'
import { planPageMove } from './pageTree'
import { followPagesInRedirects, movePageInRedirects, redirectsPath, redirectSupportFiles, restoreRedirects } from './redirects'
import { findTranslations, linkPages, restoreLinks, settleGroups, unlinkPage, type GroupedPage } from './translationGroups'

interface OpenSite {
  key: string
  repository: RepositorySummary
  pagesPrefix: string
  head: string
  tree: RepositoryTree
  /** Text of the Bro files on GitHub. */
  remote: Map<string, string>
  definition: SiteDefinition
  drafts: Map<string, Draft>
  packageManifest: string | null
  /** Text of `bro/config.json`. */
  config: string
  destination: Destination
  languages: LanguageSettings | null | 'invalid'
  layout: BroLayout
}

const navigationPath = 'bro/navigation.json'
const pagesDirectory = 'bro/pages/'
/** Actions that depend on several drafts, so they need those saved by other tabs too. */
const actionsOnManyDrafts: ContentAction['type'][] = [
  'create-page', 'create-translation', 'link-translation', 'unlink-translation', 'move-page', 'delete-page', 'discard', 'keep-mine',
]
const maximumImageSize = 5 * 1024 * 1024
const imageTypes: Record<string, string> = {
  avif: 'image/avif', gif: 'image/gif', jpeg: 'image/jpeg', jpg: 'image/jpeg',
  png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp',
}

/** Other files that a preview can show. */
const otherAssetTypes: Record<string, string> = {
  css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
  mp4: 'video/mp4', webm: 'video/webm',
}

/** Content of one site at a time: what is on GitHub plus the drafts kept in this browser. */
export class ContentWorkspace {
  private site: OpenSite | null = null
  /** Text of source files by Git identifier. */
  private readonly sources = new Map<string, string | null>()
  private queue: Promise<unknown> = Promise.resolve()
  private readonly inspector: RepositoryInspector
  private readonly store: DraftStore

  constructor(inspector: RepositoryInspector, store: DraftStore) {
    this.inspector = inspector
    this.store = store
  }

  execute(owner: string, name: string, action: ContentAction): Promise<ContentView> {
    return this.enqueue(async () => {
      if (action.type === 'open') return createView(await this.read(owner, name))
      const site = await this.current(owner, name)
      if (action.type === 'publish') return createView(await this.publish(site, action.replaceAdapter ?? false))
      if (action.type === 'change-destination') return this.changeDestination(site, action.change)
      if (action.type === 'change-languages') return createView(await this.changeLanguages(site, action.languages, action.replaceAdapter ?? false))
      if (actionsOnManyDrafts.includes(action.type)) site.drafts = await this.loadDrafts(site.key)
      const addedImage = await this.changeDrafts(site, (changed) => this.apply(changed, action))
      return { ...createView(site), ...(addedImage && { addedImage }) }
    })
  }

  readAsset(owner: string, name: string, address: string): Promise<ImageData> {
    return this.withSite(owner, name, async ({ repository, tree, drafts }) => {
      const decoded = safeDecode(address)
      const path = decoded.startsWith(sourceAssetPrefix) ? decoded.slice(sourceAssetPrefix.length) : `public${decoded}`
      const draft = drafts.get(path)?.content
      const type = { ...imageTypes, ...otherAssetTypes }[extension(path)]
      if (!type || (!draft && !tree.blobs[path])) throw new CmsError('content-missing')
      return { type, bytes: draft instanceof Uint8Array ? draft : await this.inspector.readBlob(repository, tree.blobs[path]) }
    })
  }

  readPreviewFiles(owner: string, name: string): Promise<PreviewFiles> {
    return this.withSite(owner, name, (site) => {
      const content = new Map([...site.remote.keys(), ...site.drafts.keys()].flatMap((path) => {
        const text = path.startsWith('public/') ? null : readText(site, path)
        return text === null ? [] : [[path, text] as const]
      }))
      // The preview shows Pages like the site will after the update of its adapter, which can also add files.
      const updates = adapterUpdates(site).map(({ path }) => [path, siteFile(path)] as const)
      const paths = [...new Set([...site.tree.files, ...updates.map(([path]) => path)])].filter((path) => !site.remote.has(path) || content.has(path))
      return collectPreviewFiles(paths, content, async (requested) => {
        return new Map([...await this.readSources(site, requested), ...updates])
      })
    })
  }

  /** Sources change rarely: each version is downloaded once. */
  private async readSources({ repository, tree }: Pick<OpenSite, 'repository' | 'tree'>, paths: string[]): Promise<Map<string, string | null>> {
    // A path without an identifier is not in the repository.
    const missing = [...new Set(paths.map((path) => tree.blobs[path]))].filter((blob) => blob && !this.sources.has(blob))
    if (missing.length > 0) {
      const texts = await this.inspector.readTexts(repository, missing)
      missing.forEach((blob, index) => this.sources.set(blob, texts[index]))
    }
    return new Map(paths.map((path) => [path, this.sources.get(tree.blobs[path]) ?? null]))
  }

  /**
   * Run that publishes the current commit: the workflow installed by Bro or, without it,
   * the least advanced run, because Bro cannot know which one publishes the site.
   */
  readDeployment(owner: string, name: string): Promise<Deployment> {
    return this.withSite(owner, name, async ({ repository, head, tree, destination: { settings } }) => {
      const hasBroWorkflow = tree.files.includes(deployWorkflow)
      const runs = (await this.inspector.listRuns(repository, head)).filter(({ workflow }) => !hasBroWorkflow || workflow === deployWorkflow)
      const shown = (['running', 'waiting', 'failed', 'succeeded'] as const).map((state) => runs.find((run) => run.state === state)).find(Boolean)
      return {
        state: shown?.state ?? 'none', runId: shown?.id ?? null, runUrl: shown?.url ?? null,
        ...(!hasBroWorkflow || settings === 'invalid' ? { destination: null, siteUrl: null }
          : settings ? { destination: 'ftp', siteUrl: settings.siteUrl } : { destination: 'pages', siteUrl: pagesUrl(repository) }),
      }
    })
  }

  restartDeployment(owner: string, name: string, runId: number): Promise<void> {
    return this.withSite(owner, name, ({ repository }) => this.inspector.restartRun(repository, runId))
  }

  /** Whether the credentials of the FTP server are saved on GitHub; null when the token cannot tell. */
  hasCredentials(owner: string, name: string): Promise<boolean | null> {
    return this.withSite(owner, name, ({ repository }) => this.inspector.hasSecrets(repository, Object.values(ftpSecrets)))
  }

  /** Waits for pending saves, so that they are included. */
  countDrafts(): Promise<number> {
    return this.enqueue(() => this.store.count())
  }

  /** Runs a read without delaying the actions that save content. */
  private async withSite<T>(owner: string, name: string, read: (site: OpenSite) => Promise<T>): Promise<T> {
    const isOpen = this.site?.repository.owner === owner && this.site.repository.name === name
    return read(this.site && isOpen ? this.site : await this.enqueue(() => this.current(owner, name)))
  }

  /** Actions run one at a time, in order, so each starts from the result of the previous one. */
  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation)
    this.queue = result.catch(() => undefined)
    return result
  }

  private async current(owner: string, name: string): Promise<OpenSite> {
    const { repository } = this.site ?? {}
    return this.site && repository?.owner === owner && repository.name === name ? this.site : this.read(owner, name)
  }

  private async read(owner: string, name: string): Promise<OpenSite> {
    const inspection = await this.inspector.inspect(owner, name)
    const status = classifyRepository(inspection)
    if (status.status !== 'configured') throw new CmsError('conflict')
    const { repository } = inspection
    const tree = await this.inspector.readTree(repository)
    if (!tree.head) throw new CmsError('conflict')
    const remote = await this.inspector.readContent(repository, tree)
    const key = `${repository.nodeId}:${repository.defaultBranch}`
    const drafts = await this.loadDrafts(key)
    const { packageManifest } = inspection
    const config = inspection.config!.content!
    const site: OpenSite = {
      packageManifest, config, destination: await readDestination({ repository, tree, packageManifest, config }), key, repository, pagesPrefix: status.pagesPrefix ?? '', head: tree.head, tree, remote, drafts,
      definition: readDefinition(remote.get('bro/sections.json')), languages: readLanguageSettings(config),
      layout: await describeLayout((await this.readSources({ repository, tree }, [layoutPath])).get(layoutPath) ?? null),
    }
    // Drafts that already match GitHub were published, here or by someone else.
    const published = await Promise.all([...drafts.values()].map(async (draft) => (await isPublished(site, draft) ? [draft.path] : [])))
    await this.changeDrafts(site, async (changed) => {
      published.flat().forEach((path) => changed.drafts.delete(path))
      for (const { movedFrom, ...draft } of [...changed.drafts.values()]) {
        // The move has been published, but this file was edited again in the meantime.
        if (movedFrom !== undefined && !changed.drafts.has(movedFrom)) saveDraft(changed, draft)
      }
      await this.renameTakenImages(changed)
    })
    this.site = site
    return site
  }

  private async loadDrafts(key: string): Promise<Map<string, Draft>> {
    return new Map((await this.store.load(key)).map((draft) => [draft.path, draft]))
  }

  /** Runs a change on a copy of the drafts and saves the result in one transaction, so a failure changes nothing. */
  private async changeDrafts<T>(site: OpenSite, change: (site: OpenSite) => Promise<T>): Promise<T> {
    const changed = { ...site, drafts: new Map(site.drafts) }
    const result = await change(changed)
    const saved = [...changed.drafts.values()].filter((draft) => site.drafts.get(draft.path) !== draft)
    await this.store.update(site.key, saved, [...site.drafts.keys()].filter((path) => !changed.drafts.has(path)))
    site.drafts = changed.drafts
    return result
  }

  private async apply(site: OpenSite, action: Exclude<ContentAction, { type: 'open' | 'publish' | 'change-destination' | 'change-languages' }>): Promise<string | undefined> {
    switch (action.type) {
      case 'create-page': {
        if (!action.title.trim()) throw new CmsError('title-required')
        requireFreeAddress(site, action.slug, action.language)
        return void await this.write(site, pagePath(action.slug), json(newPage(action.title.trim(), site.definition)))
      }
      case 'create-translation': return void await this.createTranslation(site, action)
      case 'link-translation': {
        if (!activeLanguages(site)) throw new CmsError('languages-invalid')
        return void await this.updateGroups(site, (pages) => linkPages(pages, action.slug, action.other))
      }
      case 'unlink-translation': {
        const text = readText(site, pagePath(action.slug))
        if (text === null) throw new CmsError('content-missing')
        // A developer can have written a value that is not a group, such as a blank text.
        if (usableGroup(readGroup(text)) === undefined) await this.write(site, pagePath(action.slug), changeGroup(text, undefined))
        return void await this.updateGroups(site, (pages) => unlinkPage(pages, action.slug))
      }
      case 'save-page': {
        const text = readText(site, pagePath(action.slug))
        if (text === null) throw new CmsError('content-missing')
        // The editor can be older than a change of the translations, also when another tab has made it.
        const stored = (await this.loadDrafts(site.key)).get(pagePath(action.slug))?.content
        const latest = typeof stored === 'string' ? stored : site.remote.get(pagePath(action.slug)) ?? text
        const document = withGroup(action.document, readGroup(latest) ?? undefined)
        return void await this.write(site, pagePath(action.slug), json(document), { base: action.base })
      }
      case 'move-page': return void await this.movePage(site, action.slug, action.newSlug)
      case 'delete-page': return void await this.deletePage(site, action.slug)
      case 'save-menus': return void await this.writeList(site, navigationPath, action.menus, action.base)
      case 'save-redirects': return void await this.writeList(site, redirectsPath, action.redirects, action.base)
      case 'add-image': return this.addImage(site, action.fileName, action.bytes)
      case 'discard': return void await this.discard(site, action.path)
      case 'keep-mine':
        for (const draft of [site.drafts.get(action.path), findOrigin(site, action.path)]) {
          if (draft) saveDraft(site, { ...draft, base: remoteContent(site, draft.path) })
        }
    }
  }

  /** The new Page starts with the content of the original. */
  private async createTranslation(site: OpenSite, { source, title, slug, language }: Extract<ContentAction, { type: 'create-translation' }>): Promise<void> {
    if (!title.trim()) throw new CmsError('title-required')
    if (!activeLanguages(site)) throw new CmsError('languages-invalid')
    const original = readText(site, pagePath(source))
    if (original === null) throw new CmsError('content-missing')
    requireFreeAddress(site, slug, language)
    let document
    try {
      document = readPageDocument(original)
    } catch (error) {
      throw new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
    }
    await this.write(site, pagePath(slug), json(withGroup({ ...document, title: title.trim() }, undefined)))
    await this.updateGroups(site, (pages) => linkPages(pages, source, slug))
  }

  /** Changes the translation groups, then removes the changes that no longer have an effect. */
  private async updateGroups(site: OpenSite, update: (pages: GroupedPage[]) => GroupedPage[] = (pages) => pages): Promise<void> {
    const pages = readGroups(site)
    const groups = new Map(settleGroups(update(pages), publishedGroups(site)).map(({ slug, group }) => [slug, group]))
    for (const { slug, group } of pages) {
      const newGroup = groups.get(slug)
      if (newGroup === group) continue
      const path = pagePath(slug)
      await this.write(site, path, changeGroup(readText(site, path)!, newGroup))
    }
  }

  private async deletePage(site: OpenSite, slug: string): Promise<void> {
    const path = pagePath(slug)
    const origin = publishedFile(site, path)
    await this.write(site, path, null)
    const draft = origin === undefined ? undefined : site.drafts.get(origin)
    if (draft) saveDraft(site, { ...draft, wasDeleted: true })
    await this.followPages(site, new Map([[slug, null]]))
    await this.updateGroups(site)
  }

  /** Moves a Page with its subpages. */
  private async movePage(site: OpenSite, slug: string, newSlug: string): Promise<void> {
    if (readText(site, pagePath(slug)) === null) throw new CmsError('content-missing')
    if (newSlug === slug) return
    const moves = planPageMove(pageSlugs(site), slug, newSlug)
    const moving = new Set(moves.map((move) => move.slug))
    for (const move of moves) requireFreeAddress(site, move.newSlug, languageOf(move.slug, activeLanguages(site)), moving)
    for (const move of moves) {
      const path = pagePath(move.slug)
      const origin = publishedFile(site, path)
      await this.write(site, pagePath(move.newSlug), readText(site, path), { movedFrom: origin })
      await this.write(site, path, null)
      await this.updateMenus(site, (menus) => followPagesInMenus(menus, new Map([[move.slug, move.newSlug]])))
      const publishedAddress = origin === undefined ? null : findRedirectableAddress(site, pageSlug(origin))
      const newAddress = pageAddress(move.newSlug, site.pagesPrefix)
      await this.updateRedirects(site, (redirects) => movePageInRedirects(redirects, { ...move, newAddress, publishedAddress }))
    }
    await this.restoreRedirectsReplacedBy(site, new Map(moves.map((move) => [move.slug, move.newSlug])))
  }

  private async discard(site: OpenSite, path: string): Promise<void> {
    if (path === navigationPath || path === redirectsPath) {
      site.drafts.delete(path)
      // The list of GitHub does not know the changes of Pages that are still pending. The other list already does.
      return path === navigationPath ? this.followPagesInMenus(site, pendingSlugs(site)) : this.followPagesInRedirects(site, pendingSlugs(site))
    }
    const discarded = findDiscarded(site, path).map((file) => {
      const { content, movedFrom } = site.drafts.get(file) ?? {}
      return { file, movedFrom, isNewPage: typeof content === 'string' && movedFrom === undefined && hasMovedAway(site, file) }
    })
    // Read before the drafts disappear. A Page that has only moved away keeps its menu items and redirects.
    const deleted = discarded.map(({ file }) => file).filter((file) => isDeletedPage(site, file))
    removeDrafts(site, discarded.map(({ file }) => file))
    const newSlugs = new Map<string, string | null>()
    for (const { file, movedFrom, isNewPage } of discarded.filter((entry) => entry.file.startsWith(pagesDirectory))) {
      // Someone may have deleted the previous file on GitHub.
      if (movedFrom !== undefined && readText(site, movedFrom) !== null) newSlugs.set(pageSlug(file), pageSlug(movedFrom))
      else if (isNewPage || readText(site, file) === null) newSlugs.set(pageSlug(file), null)
    }
    await this.followPages(site, newSlugs)
    await this.restoreRedirectsReplacedBy(site, newSlugs)
    await this.restoreReferences(site, new Set(deleted.map(pageSlug)))
    const restored = findRestored(site, discarded.map(({ file }) => file))
    await this.updateGroups(site, (pages) => restoreLinks(pages, restored))
  }

  /** Brings back the published menu items and redirects of Pages whose deletion has been discarded. */
  private async restoreReferences(site: OpenSite, slugs: ReadonlySet<string>): Promise<void> {
    if (slugs.size === 0) return
    const menus = parseSiteMenus(remoteContent(site, navigationPath))
    if (menus) {
      const published = followPagesInMenus(menus, pendingSlugs(site))
      await this.updateMenus(site, (current) => restoreMenuItems(current, published, slugs, activeLanguages(site)))
    }
    const redirects = parseSiteRedirects(remoteContent(site, redirectsPath))
    if (!redirects) return
    const published = followPagesInRedirects(redirects, pendingSlugs(site), (slug) => pageAddress(slug, site.pagesPrefix))
    const isRestored = ({ slug }: Redirect) => slug !== undefined && slugs.has(slug)
    await this.updateRedirects(site, (current) => restoreRedirects(current, published, isRestored))
  }

  /** Keeps menus and redirects on Pages that have a new slug, and removes what leads to a deleted Page, which has null. */
  private async followPages(site: OpenSite, newSlugs: ReadonlyMap<string, string | null>): Promise<void> {
    await this.followPagesInMenus(site, newSlugs)
    await this.followPagesInRedirects(site, newSlugs)
  }

  private async followPagesInMenus(site: OpenSite, newSlugs: ReadonlyMap<string, string | null>): Promise<void> {
    if (newSlugs.size > 0) await this.updateMenus(site, (menus) => followPagesInMenus(menus, newSlugs))
  }

  private async followPagesInRedirects(site: OpenSite, newSlugs: ReadonlyMap<string, string | null>): Promise<void> {
    if (newSlugs.size === 0) return
    await this.updateRedirects(site, (redirects) => followPagesInRedirects(redirects, newSlugs, (slug) => pageAddress(slug, site.pagesPrefix)))
  }

  /** A Page at the address of a redirect that led to it takes its place. When the Page leaves, the redirect is needed again. */
  private async restoreRedirectsReplacedBy(site: OpenSite, newSlugs: ReadonlyMap<string, string | null>): Promise<void> {
    const destinations = new Map([...newSlugs].filter(([slug]) => readText(site, pagePath(slug)) === null)
      .map(([slug, newSlug]) => [addressKey(pageAddress(slug, site.pagesPrefix)), newSlug]))
    const published = parseSiteRedirects(remoteContent(site, redirectsPath))
    if (destinations.size === 0 || !published?.length) return
    const followed = followPagesInRedirects(published, pendingSlugs(site), (slug) => pageAddress(slug, site.pagesPrefix))
    const isReplaced = ({ from, slug }: Redirect) => slug !== undefined && destinations.get(addressKey(from)) === slug
    await this.updateRedirects(site, (redirects) => restoreRedirects(redirects, followed, isReplaced))
  }

  private async updateMenus(site: OpenSite, update: (menus: Menu[]) => Menu[]): Promise<void> {
    const menus = readMenus(site)
    if (menus) await this.writeList(site, navigationPath, update(menus))
  }

  private async updateRedirects(site: OpenSite, update: (redirects: Redirect[]) => Redirect[]): Promise<void> {
    const redirects = readSiteRedirects(site)
    if (redirects) await this.writeList(site, redirectsPath, update(redirects))
  }

  /** Saves the menus or the redirects. */
  private writeList(site: OpenSite, path: string, list: unknown[], base?: string | null): Promise<void> {
    // A missing file already means an empty list.
    const isUnneeded = list.length === 0 && remoteContent(site, path) === null
    return this.write(site, path, isUnneeded ? null : json(list), { base })
  }

  private async addImage(site: OpenSite, fileName: string, bytes: Uint8Array): Promise<string> {
    const type = extension(fileName)
    if (!imageTypes[type] || bytes.length === 0 || bytes.length > maximumImageSize) throw new CmsError('image-invalid')
    const name = slugify(fileName.slice(0, -type.length - 1)) || 'image'
    const path = await this.findFreeImagePath(site, name, type)
    saveDraft(site, { path, base: null, content: bytes })
    return imageAddress(path)
  }

  private async findFreeImagePath(site: OpenSite, name: string, type: string): Promise<string> {
    // The store also knows the images uploaded in other tabs.
    const used = new Set([...site.tree.files, ...site.drafts.keys(), ...(await this.store.load(site.key)).map(({ path }) => path)].map((path) => path.toLowerCase()))
    let path = `public/images/${name}.${type}`
    for (let copy = 2; used.has(path); copy += 1) path = `public/images/${name}-${copy}.${type}`
    return path
  }

  /** When someone else publishes a different image with the name of an upload, the upload gets a new name. */
  private async renameTakenImages(site: OpenSite): Promise<void> {
    for (const { path, content } of [...site.drafts.values()]) {
      if (!(content instanceof Uint8Array) || remoteContent(site, path) === null) continue
      const type = extension(path)
      const newPath = await this.findFreeImagePath(site, path.slice('public/images/'.length, -type.length - 1), type)
      saveDraft(site, { path: newPath, base: null, content })
      for (const draft of [...site.drafts.values()]) {
        if (typeof draft.content !== 'string' || !usesImage(draft.content, path)) continue
        saveDraft(site, { ...draft, content: draft.content.replace(imageReference(path), imageAddress(newPath)) })
      }
      site.drafts.delete(path)
    }
  }

  /** Records new content for a file, or forgets the draft when the content is back to what GitHub has. */
  private async write(
    site: OpenSite, path: string, content: string | null, options: { base?: string | null; movedFrom?: string } = {},
  ): Promise<void> {
    const previous = site.drafts.get(path)
    // Only later edits of the moved Page inherit its origin, not its deletion or another Page at that address.
    const inherited = content !== null && previous?.content !== null ? previous?.movedFrom : undefined
    const { base = remoteContent(site, path), movedFrom = inherited } = options
    const draft: Draft = {
      // A null base is meaningful: the file did not exist when the User started.
      path, base: previous ? previous.base : base, content, ...(movedFrom && movedFrom !== path && { movedFrom }),
      ...(previous?.wasDeleted && { wasDeleted: true }),
    }
    if (await isPublished(site, draft)) site.drafts.delete(path)
    else saveDraft(site, draft)
  }

  /** Rereads the site first. Drafts are neither published nor lost. */
  private async changeDestination({ repository: { owner, name } }: OpenSite, change: DestinationChange): Promise<ContentView> {
    const site = await this.read(owner, name)
    const { commit, areSecretsLeft } = await changeDestination(this.inspector, site, change)
    if (!commit) return { ...createView(site), areSecretsLeft }
    site.head = commit.head
    await this.recordFiles(site, commit.files)
    site.destination = await readDestination(site)
    return { ...createView(site), areSecretsLeft }
  }

  /** Rereads the site first. Drafts are neither published nor lost. */
  private async changeLanguages({ repository: { owner, name } }: OpenSite, settings: LanguageSettings | null, replaceAdapter: boolean): Promise<OpenSite> {
    const site = await this.read(owner, name)
    const languages = settings && requireLanguageSettings(settings)
    const layout = usableLayout(site)
    const files: FileChange[] = []
    if (languages) {
      // The build reads what is on GitHub now; the drafts will be published later.
      const states = [{ ...site, drafts: new Map() }, site]
      requireUnusedLanguages(states, languages)
      for (const state of states) requireValidLanguages(state, languages)
      const updates = languageAdapterUpdates(site)
      if (updates.length > 0) requireValidSubpages(states[0])
      if (!replaceAdapter && updates.some(({ isCustom }) => isCustom)) throw new CmsError('adapter-changed')
      files.push(...updates.map(({ path }) => ({ path, content: siteFile(path) })))
      if (layout.update !== null) files.push({ path: layoutPath, content: layout.update })
    }
    const config = writeLanguageSettings(site.config, languages)
    // The format chosen by a developer is not a difference.
    if (!isSameJson(JSON.parse(config), JSON.parse(site.config))) files.unshift({ path: configPath, content: config })
    if (files.length === 0) return site
    const commit = await this.inspector.commit(site.repository, site.head, files, languages ? 'Set the languages of the site' : 'Turn off the languages of the site')
    site.head = commit.head
    await this.recordFiles(site, files)
    site.languages = languages
    if (languages && layout.update !== null) site.layout = { ...layout, state: 'ready', update: null }
    return site
  }

  /** Continues from the known result of a commit: GitHub may take a moment to return it. */
  private async recordFiles(site: OpenSite, files: FileChange[]): Promise<void> {
    for (const { path, content } of files) {
      delete site.tree.blobs[path]
      if (typeof content !== 'string') continue
      const blob = await gitBlobId(content)
      site.tree.blobs[path] = blob
      this.sources.set(blob, content)
      if (path === configPath) site.config = content
    }
    const removed = new Set(files.filter(({ content }) => content === null).map(({ path }) => path))
    site.tree.files = [...new Set([...site.tree.files, ...files.map(({ path }) => path)])].filter((path) => !removed.has(path))
  }

  /** Returns the site after rereading it. */
  private async publish({ repository: { owner, name } }: OpenSite, replaceAdapter: boolean): Promise<OpenSite> {
    const site = await this.read(owner, name)
    const { changes, redirectProblems, addedSupportFiles, adapterUpdates: updates, translationConflicts } = createView(site)
    if (changes.some(({ conflict }) => conflict)) throw new CmsError('content-conflict')
    if (redirectProblems > 0 || changes.some(({ problems }) => problems > 0)) throw new CmsError('content-incomplete')
    if (changes.length === 0) return site
    if (translationConflicts.length > 0) throw new CmsError('translation-conflict', translationConflicts.flat().join(', '))
    requireValidContent(site, changes, updates.length > 0)
    if (!replaceAdapter && updates.some(({ isCustom }) => isCustom)) throw new CmsError('adapter-changed')

    const published = [...site.drafts.values()].filter((draft) => isNeeded(site, draft))
    const files = published.map(({ path, content }) => ({ path, content }))
    const support = [...addedSupportFiles, ...updates.map(({ path }) => path)].map((path) => ({ path, content: siteFile(path) }))
    const lines = [
      ...published.map(({ path, content }) => `- ${content === null ? 'delete' : 'update'} ${path}`),
      ...addedSupportFiles.map((path) => `- add ${path}`), ...updates.map(({ path }) => `- update ${path}`),
    ]
    const commit = await this.inspector.commit(site.repository, site.head, [...files, ...support], `Update site content\n\n${lines.join('\n')}\n`)

    site.head = commit.head
    await this.recordFiles(site, support)
    for (const { path, content } of files) {
      if (typeof content === 'string') site.remote.set(path, content)
      else if (content === null) {
        site.remote.delete(path)
        site.tree.files = site.tree.files.filter((file) => file !== path)
        delete site.tree.blobs[path]
      }
      else {
        site.tree.files.push(path)
        site.tree.blobs[path] = commit.blobs[path]
      }
    }
    // The content is already published: if this fails, the next opening removes the drafts.
    published.forEach(({ path }) => site.drafts.delete(path))
    await this.store.removePublished(site.key, published).catch(() => undefined)
    return site
  }
}

function createView(site: OpenSite): ContentView {
  const developed = developerPages(site)
  const languages = activeLanguages(site)
  const groups = languages ? readGroups(site) : []
  const pages = pageSlugs(site).map((slug) => createPageView(site, slug, developed, groups))
  const menus = readMenus(site)
  const redirects = readSiteRedirects(site)
  return {
    destination: site.destination, definition: site.definition, branch: site.repository.defaultBranch, pagesPrefix: site.pagesPrefix, pages, menus,
    menusSource: remoteContent(site, navigationPath), menuProblems: menus ? countMenuProblems(menus, new Set(pageSlugs(site))) : 0,
    redirects, redirectsSource: remoteContent(site, redirectsPath), redirectProblems: countRedirectProblems(site, redirects),
    addedSupportFiles: missingSupportFiles(site), adapterUpdates: adapterUpdates(site), siteFiles: siteFiles(site),
    images: [...new Set([...site.tree.files, ...site.drafts.keys()])]
      .filter((path) => path.startsWith('public/') && imageTypes[extension(path)])
      .map(imageAddress).sort(),
    developerPages: developed.map(({ address }) => address),
    languages: site.languages, languageLayout: usableLayout(site).state, hasSiteLayout: site.layout.isWrapped, languageAdapterUpdates: languageAdapterUpdates(site),
    translationConflicts: findTranslationConflicts(groups.map(({ slug, group }) => ({ slug, translationGroup: group })), languages),
    changes: createChanges(site, pages, menus, groups),
  }
}

function createPageView(site: OpenSite, slug: string, developed: DeveloperPage[], groups: GroupedPage[]): PageView {
  const path = pagePath(slug)
  const address = pageAddress(slug, site.pagesPrefix)
  const languages = activeLanguages(site)
  const language = languageOf(slug, languages)
  const translations = findTranslations(groups, slug)
  const common = {
    language, translations: Object.fromEntries([languages?.default, ...languages?.others ?? []].filter((code) => code !== undefined && code !== language)
      .map((code) => [code, translations.find((page) => page.language === code)?.slug ?? null])),
    slug, address, source: remoteContent(site, path), overriddenBy: developed.find((page) => page.address === address)?.file ?? null,
    state: !site.drafts.has(path) ? 'published' as const : remoteContent(site, path) === null ? 'new' as const : 'modified' as const,
  }
  // The build rejects these names; changing the address repairs them.
  const fileNameProblems: PageProblem[] = isValidSlug(slug) ? [] : [{ sectionId: null, path: 'slug', code: 'invalid-address' }]
  try {
    const document = readPageDocument(readText(site, path) ?? '')
    return { ...common, title: document.title, document, error: null, problems: [...fileNameProblems, ...findPageProblems(document, site.definition)] }
  } catch (error) {
    return { ...common, title: slug, document: null, error: error instanceof Error ? error.message : 'unreadable', problems: fileNameProblems }
  }
}

function createChanges(site: OpenSite, pages: PageView[], menus: Menu[] | null, groups: GroupedPage[]): ContentChange[] {
  const menuProblems = menus ? countMenuProblems(menus, new Set(pages.map(({ slug }) => slug))) : 0
  const drafts = [...site.drafts.values()].filter((draft) => isNeeded(site, draft))
  const origins = new Set(drafts.map(({ path }) => findOrigin(site, path)))
  return drafts.filter((draft) => !origins.has(draft)).map(({ path, base, content, movedFrom }) => {
    const remote = remoteContent(site, path)
    const origin = findOrigin(site, path)
    const change = {
      path, discardedWith: [] as string[], unlinkedPages: [] as string[], conflict: remote !== base || (origin !== undefined && remoteContent(site, origin.path) !== origin.base),
      kind: movedFrom !== undefined ? 'moved' as const : content === null ? 'deleted' as const : remote === null ? 'added' as const : 'modified' as const,
    }
    if (path === navigationPath) return { ...change, subject: 'menus' as const, name: 'Menu', problems: menuProblems }
    if (path === redirectsPath) return { ...change, subject: 'redirects' as const, name: 'Redirect', problems: countRedirectProblems(site, readSiteRedirects(site)) }
    if (!path.startsWith(pagesDirectory)) {
      return { ...change, subject: 'image' as const, name: path.slice(path.lastIndexOf('/') + 1), problems: 0 }
    }
    const slug = pageSlug(path)
    const page = pages.find((candidate) => candidate.slug === slug)
    const linked = findDiscarded(site, path).slice(1).filter((other) => readText(site, other) !== null).map(pageSlug)
    return {
      ...change, language: languageOf(slug, activeLanguages(site)),
      unlinkedPages: findUnlinked(site, path, groups).map((other) => pages.find((candidate) => candidate.slug === other)?.title || other),
      discardedWith: linked.map((other) => pages.find((candidate) => candidate.slug === other)?.title || other), subject: 'page' as const, name: page?.title || slug, problems: page?.problems.length ?? 0,
      ...(movedFrom !== undefined && { previousAddress: pageAddress(pageSlug(movedFrom), site.pagesPrefix) }),
      ...(replacesPage(site, path) && { replacedPage: readTitle(remote!) ?? slug }),
    }
  })
}

/**
 * Files whose drafts are discarded together, starting from the requested one. A moved Page returns
 * to its previous address, so the draft that now uses that address has to go as well.
 */
function findDiscarded(site: OpenSite, path: string): string[] {
  const paths = [path]
  // The list grows while it is read.
  for (const discarded of paths) {
    const { movedFrom } = site.drafts.get(discarded) ?? {}
    if (movedFrom !== undefined && site.drafts.has(movedFrom) && !paths.includes(movedFrom)) paths.push(movedFrom)
  }
  return paths
}

/** Removes drafts, except for the departure of a Page that is still published there and has moved elsewhere. */
function removeDrafts(site: OpenSite, files: string[]): void {
  files.forEach((file) => site.drafts.delete(file))
  for (const file of files) {
    const remote = remoteContent(site, file)
    if (remote !== null && hasMovedAway(site, file)) saveDraft(site, { path: file, base: remote, content: null })
  }
}

/** Pages that are again as published after their drafts have been removed. */
function findRestored(site: OpenSite, files: string[]): Set<string> {
  return new Set(files.filter((file) => file.startsWith(pagesDirectory) && !site.drafts.has(file) && site.remote.has(file)).map(pageSlug))
}

/** Pages that lose a translation, or their place among the translations, when a change is discarded. */
function findUnlinked(site: OpenSite, path: string, groups: GroupedPage[]): string[] {
  if (groups.every(({ group, publishedGroup }) => group === undefined && publishedGroup === undefined)) return []
  const files = findDiscarded(site, path)
  const after = { ...site, drafts: new Map(site.drafts) }
  removeDrafts(after, files)
  const result = settleGroups(restoreLinks(readGroups(after), findRestored(after, files)), publishedGroups(site))
  const find = (slug: string) => result.find((page) => page.slug === slug)
  /** A moved Page returns to its published address. */
  const slugAfter = (slug: string) => {
    const { movedFrom } = (files.includes(pagePath(slug)) && site.drafts.get(pagePath(slug))) || {}
    return movedFrom === undefined ? slug : pageSlug(movedFrom)
  }
  return groups.filter((page) => {
    const left = files.includes(pagePath(page.slug)) ? undefined : find(page.slug)
    return left && findTranslations(groups, page.slug).some((other) => {
      const otherLeft = find(slugAfter(other.slug))
      const isLost = otherLeft && (left.group === undefined || left.group !== otherLeft.group)
      return isLost && (files.includes(pagePath(other.slug)) || left.group !== page.group)
    })
  }).map(({ slug }) => slug)
}

function saveDraft(site: OpenSite, draft: Draft): void {
  site.drafts.set(draft.path, draft)
}

/** Uploaded images are published only while some draft uses them. */
function isNeeded(site: OpenSite, { path, content }: Draft): boolean {
  if (!(content instanceof Uint8Array)) return true
  return [...site.drafts.values()].some((draft) => typeof draft.content === 'string' && usesImage(draft.content, path))
}

/** Matches the address of an image in JSON text, but not a longer address that contains it. */
function imageReference(path: string): RegExp {
  return new RegExp(`(?<=^|[^\\w./-]|\\\\[nrt])${imageAddress(path).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`, 'g')
}

function usesImage(content: string, path: string): boolean {
  return imageReference(path).test(content)
}

/** Site address of a file in `public`. File names can contain characters that addresses cannot. */
function imageAddress(path: string): string {
  return path.slice('public'.length).split('/').map(encodeURIComponent).join('/')
}

function safeDecode(address: string): string {
  try {
    return decodeURIComponent(address)
  } catch {
    return address
  }
}

/** Deletion of the previous file of a moved Page, while both parts of the move are pending. */
function findOrigin(site: OpenSite, path: string): Draft | undefined {
  const { movedFrom } = site.drafts.get(path) ?? {}
  const origin = movedFrom === undefined ? undefined : site.drafts.get(movedFrom)
  return origin?.content === null ? origin : undefined
}

function requireValidContent(site: OpenSite, changes: ContentChange[], isAdapterUpdated: boolean): void {
  try {
    const slugs = pageSlugs(site)
    for (const { path, subject, kind } of changes) {
      if (subject === 'page' && kind !== 'deleted') parsePage(JSON.parse(readText(site, path)!), site.definition, path)
    }
    if (isAdapterUpdated) requireValidSubpages(site)
    if (site.languages === 'invalid') parseLanguages(JSON.parse(site.config).languages)
    checkTranslations(readTranslatablePages(site), activeLanguages(site))
    // Page changes can also invalidate menus and redirects that were not edited.
    parseRedirects(JSON.parse(readText(site, redirectsPath) ?? '[]'), slugs)
    parseNavigation(JSON.parse(readText(site, navigationPath) ?? '[]'), slugs, navigationPath, activeLanguages(site))
  } catch (error) {
    throw error instanceof CmsError ? error : new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
  }
}

/** Until its update, an old adapter has ignored the files of subpages: the build has never checked them. */
function requireValidSubpages(site: OpenSite): void {
  try {
    for (const slug of pageSlugs(site).filter((candidate) => candidate.includes('/'))) {
      const path = pagePath(slug)
      if (!isValidSlug(slug)) throw new Error(`${path} has an invalid file name`)
      parsePage(JSON.parse(readText(site, path)!), site.definition, path)
    }
  } catch (error) {
    throw new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
  }
}

function requireLanguageSettings(settings: LanguageSettings): LanguageSettings {
  try {
    return parseLanguages(settings)!
  } catch (error) {
    throw new CmsError('languages-invalid', error instanceof Error ? error.message : undefined)
  }
}

/** Pages of a removed language would become second Pages of the default one. */
function requireUnusedLanguages(states: OpenSite[], languages: LanguageSettings): void {
  const previous = activeLanguages(states[0])
  for (const code of previous?.others.filter((other) => !languages.others.includes(other)) ?? []) {
    // A moved Page counts once, although its address is different on GitHub and in the drafts.
    const pages = new Set(states.flatMap((site) => pageSlugs(site).filter((slug) => languageOf(slug, previous) === code)
      .map((slug) => publishedFile(site, pagePath(slug)) ?? `new ${slug}`)))
    if (pages.size > 0) throw new CmsError('language-in-use', `${code}: ${pages.size}`)
  }
}

/** Refuses languages with which the content would be invalid. */
function requireValidLanguages(site: OpenSite, languages: LanguageSettings): void {
  const pages = readTranslatablePages(site)
  const conflicts = findTranslationConflicts(pages, languages).flat()
  if (conflicts.length > 0) throw new CmsError('translation-conflict', conflicts.join(', '))
  const menus = readMenus(site) ?? []
  const [name] = findMenuConflicts(menus, languages)
  if (name !== undefined) throw new CmsError('menu-conflict', name)
  try {
    checkTranslations(pages, languages)
    const invalid = menus.find(({ language }) => language !== undefined && !isLanguageCode(language))
    if (invalid) throw new Error(`${navigationPath}: ${invalid.name} has an invalid language`)
  } catch (error) {
    throw new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
  }
}

/** Without a language, the default one is expected. `leaving` are the slugs that the same action makes free. */
function requireFreeAddress(site: OpenSite, slug: string, language: string | undefined, leaving: ReadonlySet<string> = new Set()): void {
  if (!isValidSlug(slug)) throw new CmsError('address-invalid', slug)
  const address = pageAddress(slug, site.pagesPrefix)
  const languages = activeLanguages(site)
  if (languages && languageOf(slug, languages) !== (language ?? languages.default)) throw new CmsError('address-other-language', address)
  const isUsed = !leaving.has(slug) && pageSlugs(site).includes(slug)
  if (isUsed || developerPages(site).some((page) => page.address === address)) throw new CmsError('address-taken', address)
}

/** Address from which visitors can come after a Page moves; null when a redirect cannot use it or a developer page did. */
function findRedirectableAddress(site: OpenSite, slug: string): string | null {
  const address = pageAddress(slug, site.pagesPrefix)
  const [problems] = findRedirectProblems([{ from: address, url: '/' }], [], { files: siteFiles(site) })
  const isUsable = !problems.some((problem) => problem.startsWith('from-'))
  return isUsable && !developerPages(site).some((page) => page.address === address) ? address : null
}

function countRedirectProblems(site: OpenSite, redirects: Redirect[] | null): number {
  // An unreadable file is a problem to correct as well.
  if (!redirects) return 1
  const pages = [...pageSlugs(site).map((slug) => pageAddress(slug, site.pagesPrefix)), ...developerPages(site).map(({ address }) => address)]
  return findRedirectProblems(redirects, pageSlugs(site), { pages, files: siteFiles(site) }).filter((problems) => problems.length > 0).length
}

/** Files to add with the redirects that are about to be published. Existing ones are never replaced. */
function missingSupportFiles(site: OpenSite): string[] {
  if (!site.drafts.has(redirectsPath) || !readSiteRedirects(site)?.length) return []
  const existing = new Set(site.tree.files.map((path) => path.toLowerCase()))
  return redirectSupportFiles.filter((path) => !existing.has(path.toLowerCase()))
}

/** Files in `public/` and those generated by developer endpoints, such as `src/pages/rss.xml.ts`. */
function siteFiles(site: OpenSite): string[] {
  return [...new Set([...site.tree.files, ...site.drafts.keys()])].flatMap((path) => {
    if (path.startsWith('public/')) return [path.slice('public'.length)]
    const endpoint = /^src\/pages(\/.+)\.(?:ts|js)$/.exec(path)?.[1]
    return endpoint === undefined || /\[|\/_/.test(endpoint) ? [] : [endpoint]
  })
}

/** File on GitHub of a Page: after one or more moves, the one it started from. Undefined for a new Page. */
function publishedFile(site: OpenSite, path: string): string | undefined {
  return site.drafts.get(path)?.movedFrom ?? (isPublishedPage(site, path) ? path : undefined)
}

/** False for a new Page at the address of a published one that has moved. */
function isPublishedPage(site: OpenSite, path: string): boolean {
  return remoteContent(site, path) !== null && !hasMovedAway(site, path)
}

function hasMovedAway(site: OpenSite, path: string): boolean {
  return [...site.drafts.values()].some(({ content, movedFrom }) => movedFrom === path && content !== null)
}

/** True when the User has deleted the Page published in this file, even if other content now uses its address. */
function isDeletedPage(site: OpenSite, path: string): boolean {
  const draft = site.drafts.get(path)
  if (!path.startsWith(pagesDirectory) || remoteContent(site, path) === null) return false
  // Deletions saved before the flag existed have only the empty file.
  return draft?.wasDeleted === true || (draft?.content === null && !hasMovedAway(site, path))
}

/** A moved Page is now in the file of a published one that has been deleted. */
function replacesPage(site: OpenSite, path: string): boolean {
  return site.drafts.get(path)?.movedFrom !== undefined && isPublishedPage(site, path)
}

/** Adapter files to update, because earlier versions ignore subpages. */
function adapterUpdates(site: OpenSite): AdapterUpdate[] {
  // Subpages can also come from a developer: menus and redirects can name them only with a recent adapter.
  const hasSubpages = pageSlugs(site).some((slug) => slug.includes('/'))
  const hasPublished = [...site.remote.keys()].some((path) => path.startsWith(pagesDirectory) && pageSlug(path).includes('/'))
  const updates = [
    ...hasSubpages ? findAdapterUpdates(site.tree.blobs, 'subpages', hasPublished) : [], ...activeLanguages(site) ? languageAdapterUpdates(site) : [],
  ]
  return [...new Map(updates.map((update) => [update.path, update])).values()]
}

/** Adapter files to update for the languages, whether they are already on or about to be. */
function languageAdapterUpdates(site: OpenSite): AdapterUpdate[] {
  return findAdapterUpdates(site.tree.blobs, 'languages', activeLanguages(site) !== null)
}

/** The new layout needs the current `content.ts` and two components, which an adapter kept as its developer wrote it can lack. */
function usableLayout(site: OpenSite): BroLayout {
  const updated = languageAdapterUpdates(site).map(({ path }) => path)
  const content = 'bro/astro/content.ts'
  const isSupported = (updated.includes(content) || site.tree.blobs[content] === adapterVersions[content].at(-1))
    && ['bro/astro/BroLanguages.astro', 'bro/astro/BroAlternates.astro'].every((path) => updated.includes(path) || site.tree.blobs[path] !== undefined)
  return site.layout.update === null || isSupported ? site.layout : { ...site.layout, state: 'custom', update: null }
}

/** With invalid settings, content is still editable as if the Site had one language. */
function activeLanguages({ languages }: OpenSite): LanguageSettings | null {
  return languages === 'invalid' ? null : languages
}

/** Any value that a developer wrote as the group; undefined without one. In an unreadable file that names one, null. */
function readGroup(text: string): unknown {
  // Most Pages have no group: do not parse them.
  if (!text.includes('"translationGroup"')) return undefined
  try {
    return (JSON.parse(text) as { translationGroup?: unknown } | null)?.translationGroup
  } catch {
    return null
  }
}

function withGroup(page: PageDocument, group: unknown): PageDocument {
  const { translationGroup: _previous, ...others } = page
  return (group === undefined ? others : { ...others, translationGroup: group }) as PageDocument
}

/** Text of a Page with another group, or with none. */
function changeGroup(text: string, group: string | undefined): string {
  let page: unknown
  try {
    page = JSON.parse(text)
  } catch (error) {
    throw new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
  }
  if (typeof page !== 'object' || page === null) throw new CmsError('content-invalid')
  return json(withGroup(page as PageDocument, group))
}

function readTranslatablePages(site: OpenSite): { slug: string; translationGroup: unknown }[] {
  return pageSlugs(site).map((slug) => ({ slug, translationGroup: readGroup(readText(site, pagePath(slug))!) }))
}

function readGroups(site: OpenSite): GroupedPage[] {
  const languages = activeLanguages(site)
  return readTranslatablePages(site).filter(({ translationGroup }) => translationGroup !== null).map(({ slug, translationGroup }) => {
    const path = pagePath(slug)
    const origin = publishedFile(site, path)
    return {
      slug, language: languageOf(slug, languages), group: usableGroup(translationGroup),
      publishedGroup: usableGroup(readGroup((origin && site.remote.get(origin)) ?? '')),
    }
  })
}

function publishedGroups({ remote }: OpenSite): string[] {
  return [...remote].flatMap(([path, text]) => (path.startsWith(pagesDirectory) ? usableGroup(readGroup(text)) ?? [] : []))
}

function usableGroup(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

/** New slug of each published Page that has moved, or null when it has been deleted. */
function pendingSlugs(site: OpenSite): Map<string, string | null> {
  const drafts = [...site.drafts.values()].filter(({ path }) => path.startsWith(pagesDirectory))
  return new Map([
    ...drafts.filter(({ path, content }) => content === null || replacesPage(site, path)).map(({ path }) => [pageSlug(path), null] as const),
    ...drafts.flatMap(({ path, content, movedFrom }) => (content === null || movedFrom === undefined ? [] : [[pageSlug(movedFrom), pageSlug(path)] as const])),
  ])
}

/** Null when the file cannot be read. */
function readSiteRedirects(site: OpenSite): Redirect[] | null {
  return parseSiteRedirects(readText(site, redirectsPath))
}

function parseSiteRedirects(text: string | null): Redirect[] | null {
  try {
    return readRedirects(JSON.parse(text ?? '[]'))
  } catch {
    return null
  }
}

function readTitle(text: string): string | null {
  try {
    return readPageDocument(text).title || null
  } catch {
    return null
  }
}

function readDefinition(text: string | undefined): SiteDefinition {
  try {
    return parseSiteDefinition(JSON.parse(text ?? 'null'))
  } catch (error) {
    throw new CmsError('content-invalid', error instanceof Error ? error.message : undefined)
  }
}

function readMenus(site: OpenSite): Menu[] | null {
  return parseSiteMenus(readText(site, navigationPath))
}

function parseSiteMenus(text: string | null): Menu[] | null {
  try {
    const menus = JSON.parse(text ?? '[]')
    const isItem = (item: { label?: unknown; children?: unknown }): boolean =>
      typeof item?.label === 'string' && Array.isArray(item.children) && item.children.every(isItem)
    const isReadable = Array.isArray(menus)
      && menus.every((menu) => typeof menu?.name === 'string' && Array.isArray(menu.pageTree) && menu.pageTree.every(isItem))
    return isReadable ? menus : null
  } catch {
    return null
  }
}

/** Current text of a Bro file, with its draft applied; null when it does not exist. */
function readText(site: OpenSite, path: string): string | null {
  const draft = site.drafts.get(path)
  return draft ? draft.content as string | null : site.remote.get(path) ?? null
}

/** Content on GitHub in the form stored as a draft base. Images are identified by their Git blob. */
function remoteContent({ remote, tree }: OpenSite, path: string): string | null {
  return remote.get(path) ?? (path.startsWith('public/') ? tree.blobs[path] : null) ?? null
}

async function isPublished(site: OpenSite, { path, base, content, movedFrom }: Draft): Promise<boolean> {
  const remote = remoteContent(site, path)
  // A Page can move to the address of another with the same content: the move is still to be published.
  if (movedFrom !== undefined && remote === base && remoteContent(site, movedFrom) !== null) return false
  if (content === remote) return true
  // Someone else may have published a different image with the same name.
  if (content instanceof Uint8Array) return remote !== null && await gitBlobId(content) === remote
  if (content === null || remote === null) return false
  try {
    // Formatting differences are not changes.
    return isSameJson(JSON.parse(content), JSON.parse(remote))
  } catch {
    return false
  }
}

/** Ignores the order of object properties, which has no meaning. */
function isSameJson(first: unknown, second: unknown): boolean {
  if (typeof first !== 'object' || typeof second !== 'object' || first === null || second === null) return first === second
  if (Array.isArray(first) !== Array.isArray(second)) return false
  const keys = Object.keys(first)
  return keys.length === Object.keys(second).length && keys.every((key) =>
    key in second && isSameJson((first as Record<string, unknown>)[key], (second as Record<string, unknown>)[key]))
}

function pageSlugs(site: OpenSite): string[] {
  return [...new Set([...site.remote.keys(), ...site.drafts.keys()])]
    .filter((path) => path.startsWith(pagesDirectory) && readText(site, path) !== null)
    .map(pageSlug).sort((first, second) => Number(second === 'index') - Number(first === 'index') || first.localeCompare(second))
}

interface DeveloperPage { address: string; file: string }

function developerPages({ tree }: OpenSite): DeveloperPage[] {
  return tree.files.flatMap((file) => {
    const route = /^src\/pages\/(.*)\.(?:astro|md|mdx|html)$/.exec(file)?.[1]
    // Brackets mark dynamic routes; a leading underscore excludes a file from the site.
    if (route === undefined || /\[|(^|\/)_/.test(route)) return []
    const path = route.replace(/(^|\/)index$/, '')
    return [{ address: path ? `/${path}/` : '/', file }]
  })
}

function pagesUrl({ owner, name }: RepositorySummary): string {
  const host = `${owner.toLowerCase()}.github.io`
  return name.toLowerCase() === host ? `https://${host}/` : `https://${host}/${name}/`
}

function pagePath(slug: string): string {
  return `${pagesDirectory}${slug}.json`
}

function pageSlug(path: string): string {
  return path.slice(pagesDirectory.length, -'.json'.length)
}

function extension(path: string): string {
  return /\.([a-z0-9]+)$/i.exec(path)?.[1].toLowerCase() ?? ''
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}
