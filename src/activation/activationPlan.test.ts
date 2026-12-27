import manifest from '../../package.json?raw'
import { describe, expect, it } from 'vitest'
import { parseNavigation, parsePage, parseSiteDefinition } from '../../site/bro/astro/contract'
import { parseBroConfig } from '../repositories/broConfig'
import { redirectSupportFiles } from '../content/redirects'
import { defaultOptions, planActivation, type ActivationOptions, type RepositorySnapshot, newSiteAstroVersion } from './activationPlan'

const empty: RepositorySnapshot = {
  repository: { id: 1, nodeId: 'R_1', name: 'Mio.Sito', owner: 'owner', description: null, private: false, defaultBranch: 'trunk' },
  head: null, files: [], packageManifest: null, isAstroProject: false, configured: null,
}
const astro: RepositorySnapshot = {
  ...empty, head: 'abc', isAstroProject: true,
  files: ['astro.config.mjs', 'package.json', 'package-lock.json', 'src/pages/index.astro', 'src/layouts/Base.astro'],
  packageManifest: '{"scripts":{"build":"astro build"},"dependencies":{"astro":"^7.0.0"}}',
}

function plan(snapshot: RepositorySnapshot, options: Partial<ActivationOptions> = {}) {
  const result = planActivation(snapshot, { ...defaultOptions(snapshot), ...options })
  const content = (path: string) => result.files.find((file) => file.path === path)?.content ?? ''
  return { ...result, content, paths: result.files.map(({ path }) => path) }
}

describe('new site', () => {
  it('creates a complete site whose content satisfies the contract', () => {
    const { kind, problems, content, paths } = plan(empty, { websiteName: 'Caffè' })
    const definition = parseSiteDefinition(JSON.parse(content('bro/sections.json')))

    expect({ kind, problems }).toEqual({ kind: 'new-site', problems: [] })
    expect(parseBroConfig(content('bro/config.json'))).toMatchObject({ websiteName: 'Caffè', productionBranch: 'trunk' })
    expect(parsePage(JSON.parse(content('bro/pages/index.json')), definition, 'index')).toMatchObject({ title: 'Home' })
    expect(parseNavigation(JSON.parse(content('bro/navigation.json')), ['index'])).toHaveLength(1)
    expect(JSON.parse(content('package.json'))).toMatchObject({ name: 'mio-sito' })
    expect(paths).toContain('.github/workflows/bro-deploy.yml')
    expect(paths).toEqual(expect.arrayContaining(redirectSupportFiles))
    for (const { type } of definition.sections) expect(paths).toContain(`src/components/bro/${type}.astro`)
  })

  it.each(['README.md', 'readme.md'])('does not add a second README next to %s', (name) => {
    const result = plan({ ...empty, files: [name] })

    expect(result.kept).toEqual([name])
    expect(result.paths).not.toContain('README.md')
  })

  it('keeps the README and configuration of a repository initialized earlier', () => {
    const result = plan({
      ...empty, files: ['README.md', 'bro/config.json'], configured: { websiteName: 'Sito', pagesPrefix: '' },
    })

    expect(result.problems).toEqual([])
    expect(result.kept.sort()).toEqual(['README.md', 'bro/config.json'])
    expect(result.paths).toContain('package.json')
  })
})

describe('existing Astro site', () => {
  it('adds only new files and wraps pages in the chosen layout', () => {
    const { kind, problems, paths, content } = plan(astro)

    expect({ kind, problems }).toEqual({ kind: 'existing-site', problems: [] })
    expect(paths.filter((path) => astro.files.includes(path))).toEqual([])
    expect(content('src/layouts/BroPage.astro')).toContain('from "./Base.astro"')
  })

  it('installs the redirect route at the root and does not mistake it for a developer route', () => {
    expect(plan(astro, { pagesPrefix: 'pagine' }).paths).toEqual(expect.arrayContaining(redirectSupportFiles))
    const files = [...astro.files, 'src/pages/[...zBroRedirect].astro']
    expect(plan({ ...astro, files }).problems).not.toContainEqual({ kind: 'prefix-required' })
  })

  it('does not choose by default a layout that may need more than a title', () => {
    const files = astro.files.map((path) => path.replace('Base.astro', 'BlogPost.astro'))

    expect(defaultOptions({ ...astro, files }).layout).toBeNull()
    expect(plan({ ...astro, files }).layouts).toEqual(['src/layouts/BlogPost.astro'])
  })

  it('leaves publishing to existing workflows by default', () => {
    const result = plan({ ...astro, files: [...astro.files, '.github/workflows/deploy.yml'] })

    expect(result.hasWorkflow).toBe(true)
    expect(result.paths.some((path) => path.startsWith('.github/'))).toBe(false)
  })

  it('omits the publishing workflow when the user declines it', () => {
    expect(plan(astro, { addPagesWorkflow: false }).paths).not.toContain('.github/workflows/bro-deploy.yml')
  })

  it.each([
    ['a root catch-all route', { files: [...astro.files, 'src/pages/[...slug].astro'] }],
    ['a root catch-all directory', { files: [...astro.files, 'src/pages/[...slug]/index.astro'] }],
    ['Starlight', { packageManifest: '{"dependencies":{"astro":"^7.0.0","@astrojs/starlight":"1"}}' }],
  ])('places pages under a prefix when the site has %s', (_scenario, overrides) => {
    const snapshot = { ...astro, ...overrides }
    expect(plan(snapshot).problems).toEqual([{ kind: 'prefix-required' }])
    expect(plan(snapshot, { pagesPrefix: 'Pagine/' }).problems).toEqual([{ kind: 'prefix-invalid' }])

    const { problems, content } = plan(snapshot, { pagesPrefix: 'pagine' })
    expect(problems).toEqual([])
    expect(JSON.parse(content('bro/config.json'))).toMatchObject({ pagesPrefix: 'pagine' })
    expect(content('src/pages/pagine/[...broPage].astro')).toContain("from '../../../bro/astro/content'")
  })

  it.each<[string, Partial<RepositorySnapshot>, object]>([
    ['a file Bro needs already exists', { files: [...astro.files, 'bro/sections.json'] }, { kind: 'conflict', paths: ['bro/sections.json'] }],
    ['a file has the name of a directory Bro needs', { files: [...astro.files, 'bro'] }, { kind: 'conflict', paths: ['bro'] }],
    ['an existing path differs only in letter case', { files: [...astro.files, 'src/layouts/bropage.astro'] }, { kind: 'conflict', paths: ['src/layouts/bropage.astro'] }],
    ['the kept prefix is used by a developer route', {
      files: [...astro.files, 'bro/config.json', 'src/pages/blog/[...slug].astro'], configured: { websiteName: 'Sito', pagesPrefix: 'blog' },
    }, { kind: 'prefix-taken' }],
    ['Astro is too old', { packageManifest: '{"dependencies":{"astro":"^4.16.0"}}' }, { kind: 'unsupported-astro' }],
    ['there is no source directory', { files: ['astro.config.mjs'] }, { kind: 'no-source-directory' }],
    ['the project is not Astro', { isAstroProject: false }, { kind: 'not-astro' }],
    ['the kept configuration lacks a required prefix', {
      files: [...astro.files, 'bro/config.json', 'src/pages/[...slug].astro'], configured: { websiteName: 'Sito', pagesPrefix: '' },
    }, { kind: 'prefix-missing-in-config' }],
  ])('blocks activation when %s', (_scenario, overrides, problem) => {
    expect(plan({ ...astro, ...overrides }).problems).toEqual([problem])
  })
})

describe('publishing workflow', () => {
  it.each([
    ['package-lock.json', 'npm ci', 'npm run build -- --site'],
    ['pnpm-lock.yaml', 'pnpm install --frozen-lockfile', 'pnpm run build --site'],
    ['yarn.lock', 'yarn install', 'yarn run build --site'],
  ])('installs and builds with the package manager of %s', (lockfile, install, build) => {
    const files = ['astro.config.mjs', 'src/pages/index.astro', lockfile]
    const workflow = plan({ ...astro, files }).content('.github/workflows/bro-deploy.yml')

    expect(workflow).toContain(install)
    expect(workflow).toContain(build)
    expect(workflow).toContain('branches: ["trunk"]')
  })

  it('does not append Astro arguments to a build script that ends with another command', () => {
    const packageManifest = '{"scripts":{"build":"astro build && pagefind"},"dependencies":{"astro":"7"}}'

    const result = plan({ ...astro, packageManifest })
    expect(result.content('.github/workflows/bro-deploy.yml')).toContain('- run: npm run build\n')
    expect(result.customBuild).toBe(true)
  })
})

it('creates new Sites with the Astro major version that renders the preview', () => {
  const major = (version: string) => /\d+/.exec(version)![0]

  expect(major(newSiteAstroVersion)).toBe(major(JSON.parse(manifest).dependencies.astro))
})
