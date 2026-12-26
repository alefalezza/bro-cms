import type { RepositorySummary } from '../repositories/repositorySelection'
import { pagesWorkflow, projectCommands } from './pagesWorkflow'
import { siteFile, siteFilesUnder } from './siteFiles'

export interface RepositorySnapshot {
  repository: RepositorySummary
  /** Commit the plan is based on; null before the first commit. */
  head: string | null
  files: string[]
  packageManifest: string | null
  isAstroProject: boolean
  /** Values of an existing valid configuration, which activation keeps. */
  configured: { websiteName: string; pagesPrefix: string } | null
}

export interface ActivationOptions {
  websiteName: string
  /** Existing Astro layout that wraps Bro Pages; null uses a plain page. */
  layout: string | null
  /** First URL segment of every Bro Page; empty places them at the site root. */
  pagesPrefix: string
  addPagesWorkflow: boolean
}

export type ActivationProblem =
  | { kind: 'conflict'; paths: string[] }
  | { kind: 'not-astro' | 'no-source-directory' | 'unsupported-astro' }
  | { kind: 'name-required' | 'prefix-required' | 'prefix-invalid' | 'prefix-taken' | 'prefix-missing-in-config' }

export interface PlannedFile { path: string; content: string }

export interface ActivationPlan {
  kind: 'new-site' | 'existing-site'
  files: PlannedFile[]
  /** Existing Bro content left unchanged. */
  kept: string[]
  layouts: string[]
  needsPrefix: boolean
  hasWorkflow: boolean
  /** The build script cannot receive the GitHub Pages address, so a developer must check it. */
  customBuild: boolean
  problems: ActivationProblem[]
}

export const minimumAstroVersion = 5
export const newSiteAstroVersion = '7.5.3'
export const adapterPath = 'bro/astro/content.ts'
const workflowPath = '.github/workflows/bro-deploy.yml'
const layoutPath = 'src/layouts/BroPage.astro'

export function defaultOptions(snapshot: RepositorySnapshot): ActivationOptions {
  return {
    websiteName: snapshot.configured?.websiteName ?? snapshot.repository.name,
    layout: findBaseLayout(snapshot.files),
    pagesPrefix: snapshot.configured?.pagesPrefix ?? '',
    addPagesWorkflow: !hasWorkflows(snapshot.files),
  }
}

/** Decides which files activation adds. It never plans a change to an existing file. */
export function planActivation(snapshot: RepositorySnapshot, options: ActivationOptions): ActivationPlan {
  // Paths differing only in letter case collide on macOS and Windows.
  const existing = new Map(snapshot.files.map((path) => [path.toLowerCase(), path]))
  const findExisting = (path: string) => existing.get(path.toLowerCase())
  const isNew = isUnusedRepository(snapshot.files)
  const layouts = findLayouts(snapshot.files)
  const needsPrefix = !isNew && (hasCatchAllRoute(snapshot.files, '') || usesStarlight(snapshot.packageManifest))
  const pagesPrefix = snapshot.configured?.pagesPrefix ?? (needsPrefix ? options.pagesPrefix : '')

  const planned = [
    ...commonFiles(snapshot, options, pagesPrefix),
    ...(isNew ? newSiteFiles(snapshot, options) : [bridgeLayout(options.layout)]),
    ...(isNew || options.addPagesWorkflow ? [workflow(snapshot, isNew)] : []),
  ]
  // A repository configured earlier may already hold content: keep it instead of reporting a conflict.
  const isKept = ({ path }: PlannedFile) => findExisting(path) !== undefined
    && (path === 'README.md' || (snapshot.configured !== null && /^bro\/(?!astro\/)/.test(path)))
  const files = planned.filter((file) => !isKept(file))
  // A file named like one of the planned directories is a conflict too.
  const conflicts = [...new Set(files.flatMap(({ path }) =>
    [...parentDirectories(path), path].flatMap((candidate) => findExisting(candidate) ?? [])))]

  return {
    kind: isNew ? 'new-site' : 'existing-site',
    files, kept: planned.filter(isKept).map(({ path }) => findExisting(path) ?? path), layouts, needsPrefix,
    hasWorkflow: hasWorkflows(snapshot.files),
    customBuild: !isNew && !projectCommands(new Set(snapshot.files), snapshot.packageManifest).receivesAddress,
    problems: [
      ...(isNew ? [] : projectProblems(snapshot)),
      ...(options.websiteName.trim() ? [] : [{ kind: 'name-required' as const }]),
      ...(needsPrefix || pagesPrefix ? prefixProblems(pagesPrefix, snapshot) : []),
      ...(conflicts.length > 0 ? [{ kind: 'conflict' as const, paths: conflicts }] : []),
    ],
  }
}

function commonFiles(snapshot: RepositorySnapshot, options: ActivationOptions, pagesPrefix: string): PlannedFile[] {
  const route = siteFile('src/pages/[...broPage].astro')
  const redirectRoute = 'src/pages/[...zBroRedirect].astro'
  return [
    {
      path: 'bro/config.json',
      content: json({
        version: '1.0.0', websiteName: options.websiteName.trim(), framework: 'astro',
        productionBranch: snapshot.repository.defaultBranch, ...(pagesPrefix && { pagesPrefix }),
      }),
    },
    { path: 'bro/sections.json', content: siteFile('bro/sections.json') },
    ...[...siteFilesUnder('bro/astro/'), ...siteFilesUnder('src/components/bro/')]
      .map((path) => ({ path, content: siteFile(path) })),
    pagesPrefix
      // The route moves one directory deeper, and so do its relative imports.
      ? { path: `src/pages/${pagesPrefix}/[...broPage].astro`, content: route.replaceAll("from '../", "from '../../") }
      : { path: 'src/pages/[...broPage].astro', content: route },
    // Always at the root, because old addresses can be anywhere.
    { path: redirectRoute, content: siteFile(redirectRoute) },
  ]
}

function bridgeLayout(layout: string | null): PlannedFile {
  if (!layout) return { path: layoutPath, content: siteFile('src/layouts/plain.astro') }
  const specifier = `./${layout.slice('src/layouts/'.length)}`
  return {
    path: layoutPath,
    // A function keeps characters such as `$` in the file name literal.
    content: siteFile('src/layouts/wrapped.astro').replace("'__SITE_LAYOUT__'", () => JSON.stringify(specifier)),
  }
}

function newSiteFiles({ repository }: RepositorySnapshot, { websiteName }: ActivationOptions): PlannedFile[] {
  const name = websiteName.trim()
  return [
    { path: layoutPath, content: siteFile('new/layout.astro') },
    { path: 'README.md', content: `# ${name}\n\nAstro site managed with Bro CMS.\n` },
    { path: '.gitignore', content: 'node_modules/\ndist/\n.astro/\n.env\n' },
    { path: 'astro.config.mjs', content: "import { defineConfig } from 'astro/config'\n\nexport default defineConfig({})\n" },
    { path: 'tsconfig.json', content: json({ extends: 'astro/tsconfigs/strict' }) },
    {
      path: 'package.json',
      content: json({
        name: repository.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'site',
        private: true, type: 'module',
        scripts: { dev: 'astro dev', build: 'astro build', preview: 'astro preview' },
        dependencies: { astro: newSiteAstroVersion },
      }),
    },
    {
      path: 'bro/pages/index.json',
      content: json({
        title: 'Home', layout: 'standard',
        areas: { main: [{ id: 'welcome', type: 'hero', title: name, text: 'Il sito è pronto.' }] },
      }),
    },
    {
      path: 'bro/navigation.json',
      content: json([{ name: 'main', pageTree: [{ label: 'Home', slug: 'index', children: [] }] }]),
    },
  ]
}

function workflow({ repository, files, packageManifest }: RepositorySnapshot, isNew: boolean): PlannedFile {
  const commands = projectCommands(new Set(files), isNew ? '{"scripts":{"build":"astro build"}}' : packageManifest)
  return { path: workflowPath, content: pagesWorkflow(repository.defaultBranch, commands) }
}

function projectProblems({ isAstroProject, files, packageManifest }: RepositorySnapshot): ActivationProblem[] {
  if (!isAstroProject) return [{ kind: 'not-astro' }]
  if (!files.some((path) => path.startsWith('src/'))) return [{ kind: 'no-source-directory' }]
  const major = Number(/\d+/.exec(dependencies(packageManifest).astro ?? '')?.[0] ?? minimumAstroVersion)
  return major < minimumAstroVersion ? [{ kind: 'unsupported-astro' }] : []
}

function prefixProblems(prefix: string, { files, configured }: RepositorySnapshot): ActivationProblem[] {
  if (!prefix) return [{ kind: configured ? 'prefix-missing-in-config' : 'prefix-required' }]
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(prefix)) return [{ kind: 'prefix-invalid' }]
  return hasCatchAllRoute(files, `${prefix}/`) ? [{ kind: 'prefix-taken' }] : []
}

function hasCatchAllRoute(files: string[], directory: string): boolean {
  const start = `src/pages/${directory}[...`
  // Bro's own routes are reported as conflicts, not as developer catch-alls.
  return files.some((path) => path.startsWith(start) && !/\/\[\.\.\.(?:broPage|zBroRedirect)\]\.astro$/.test(path))
}

function findLayouts(files: string[]): string[] {
  return files.filter((path) => /^src\/layouts\/.+\.astro$/.test(path) && path !== layoutPath).sort()
}

/** Only general-purpose layouts are safe defaults: others may require data that Bro Pages do not have. */
function findBaseLayout(files: string[]): string | null {
  return findLayouts(files).find((path) => /\/(base|main|default|site)?-?(layout)?\.astro$/i.test(path)) ?? null
}

function hasWorkflows(files: string[]): boolean {
  return files.some((path) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path))
}

function parentDirectories(path: string): string[] {
  const parts = path.split('/').slice(0, -1)
  return parts.map((_part, index) => parts.slice(0, index + 1).join('/'))
}

/** True when nothing but a README and Bro content exists, so a complete site can be created. */
function isUnusedRepository(files: string[]): boolean {
  return files.every((path) => /^readme\.md$/i.test(path) || /^bro\/(?!astro\/)/.test(path))
}

function usesStarlight(packageManifest: string | null): boolean {
  // Starlight adds its own root catch-all route, which does not appear among the files.
  return '@astrojs/starlight' in dependencies(packageManifest)
}

function dependencies(packageManifest: string | null): Record<string, string> {
  try {
    const manifest = JSON.parse(packageManifest ?? '{}')
    return { ...manifest?.devDependencies, ...manifest?.dependencies }
  } catch {
    return {}
  }
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}
