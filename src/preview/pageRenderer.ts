import { transform as compileAstro, type TransformOptions, type TransformResult } from '@astrojs/compiler'
import type { SSRElement } from 'astro'
import { transform as compileScript } from 'sucrase'
import * as contract from '../../site/bro/astro/contract'
import { pageAddress } from '../content/pageDocument'
import { attributes, createCompilerRuntime, createResult, htmlComponent, renderRoute } from './astroRuntime'
import { findReferences, hasImports, joinPath, matchGlob, readAliases, resolveImport, sourceAssetPrefix, type PathAliases } from './moduleResolution'
import { createPlaceholder, withPlaceholders } from './placeholder'
import { completeContent } from './previewContent'
import { routePattern, type PreviewFiles } from './previewFiles'
import { previewSite } from './previewSite'
import { rewriteStyle } from './styles'

/** Something the site uses that a preview without the real build cannot show. */
export interface PreviewNotice { kind: 'module' | 'style' | 'script' | 'content'; name: string }

export interface RenderedPage {
  address: string
  html: string
  /** Whether the styles need the Tailwind compiler to run in the page. */
  usesTailwind: boolean
  notices: PreviewNotice[]
}

export interface PreviewRequest extends PreviewFiles { slug: string }

const contractPath = 'bro/astro/contract.ts'
const imagePattern = /\.(avif|gif|jpe?g|png|svg|webp)$/i
const tailwindImport = /@import\s*["']tailwindcss(?:\/[^"']*)?["']|@tailwind\s+\w+/
/** Directives that need files or packages of the build: one of them would stop the whole compilation. */
const tailwindBuildDirective = /@(plugin|config|reference)\s+["']([^"']+)["']\s*(?:\{[^}]*\}|;|$)/g
const tailwindSyntax = /@(theme|apply|utility|variant|custom-variant|source|reference)\b/

type Module = Record<string, unknown>
interface CompiledFile { code: string; css: string[]; scripts: TransformResult['scripts']; skippedStyles: string[] }

/** Renders a Bro Page with the components of the site, without its build. */
export class PageRenderer {
  /** Results of earlier previews: usually only content changes between two of them. */
  private readonly compiled = new Map<string, { source: string; result: CompiledFile }>()

  async render({ files, paths, slug }: PreviewRequest): Promise<RenderedPage> {
    const route = Object.keys(files).find((path) => routePattern.test(path))
    if (!route) throw new Error('Missing src/pages/[...broPage].astro')
    const site = new SiteModules(completeContent(files), paths, await this.compileAll(files))

    const { default: component, getStaticPaths } = site.load(route) as {
      default: unknown; getStaticPaths(): Promise<StaticPath[]> | StaticPath[]
    }
    site.loadGlobs()
    const page = (await getStaticPaths()).find(({ params }) => (params.broPage ?? 'index') === slug)
    if (!page) throw new Error(`Page not found: ${slug}`)

    const { pagesPrefix = '' } = JSON.parse(files['bro/config.json'] ?? '{}') as { pagesPrefix?: string }
    const { styles, usesTailwind } = site.collectStyles()
    const address = pageAddress(slug, pagesPrefix)
    const result = createResult(address, page.params, styles, site.scripts)
    const html = await renderRoute(result, component, page.props ?? {})
    return { address, html, usesTailwind, notices: site.notices }
  }

  private async compileAll(files: Record<string, string>): Promise<Map<string, CompiledFile>> {
    const sources = Object.entries(files).filter(([path]) => /\.(astro|ts|js|mjs)$/.test(path) && path !== contractPath)
    return new Map(await Promise.all(sources.map(async ([path, source]) => {
      const known = this.compiled.get(path)
      if (known?.source === source) return [path, known.result] as const
      const result = await compile(path, source)
      this.compiled.set(path, { source, result })
      return [path, result] as const
    })))
  }
}

interface StaticPath { params: Record<string, string | undefined>; props?: Record<string, unknown> }

async function compile(path: string, source: string): Promise<CompiledFile> {
  try {
    if (!path.endsWith('.astro')) return { code: toFunctionBody(source), css: [], scripts: [], skippedStyles: [] }
    const skippedStyles: string[] = []
    // The published types omit `renderScript`, which Astro itself uses.
    const options: TransformOptions & { renderScript: boolean } = {
      filename: `/${path}`, internalURL: 'astro/compiler-runtime', resultScopedSlot: true, renderScript: true, compact: 'jsx', scopedStyleStrategy: 'attribute', sourcemap: false,
      preprocessStyle: async (content, { lang }) => {
        if (!lang || lang === 'css') return { code: content }
        skippedStyles.push(lang)
        return { code: '' }
      },
    }
    const { code, css, scripts, diagnostics } = await compileAstro(source, options)
    const error = diagnostics.find(({ severity }) => Number(severity) === 1)
    if (error) throw new Error(error.text)
    // These imports repeat the others only to describe components that run in the browser.
    const usedCode = code.replace(/^import \* as (\$\$module\d+) from .*$/gm, 'const $1 = {}')
    return { code: toFunctionBody(usedCode), css, scripts, skippedStyles }
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Removes types and replaces module syntax, which a function body cannot contain. */
function toFunctionBody(source: string): string {
  const { code } = compileScript(source, { transforms: ['typescript', 'imports'], disableESTransforms: true, production: true })
  return code.replace(/\bimport\.meta\.glob\b/g, '__glob').replace(/\bimport\.meta\.env\b/g, '__env').replace(/\bimport\.meta\b/g, '__meta')
}

/** Loads the modules of one preview and gathers the styles and scripts of those actually used. */
class SiteModules {
  readonly notices: PreviewNotice[] = []
  /** Modules with exports that are not known, and the name of what is missing. */
  private readonly incomplete = new Map<Module, string>()
  private readonly files: Record<string, string>
  private readonly paths: ReadonlySet<string>
  private readonly compiled: ReadonlyMap<string, CompiledFile>
  private readonly aliases: PathAliases
  private readonly modules = new Map<string, Module>()
  private readonly compilerRuntime = createCompilerRuntime((name) => {
    this.notify('module', name)
    return createPlaceholder(name)
  })
  /** In load order, which is also the order of precedence of their styles. */
  private readonly css: { path: string; text: string }[] = []
  /** By the identifier that the compiled component uses to render them. */
  readonly scripts = new Map<string, string>()

  constructor(files: Record<string, string>, paths: string[], compiled: ReadonlyMap<string, CompiledFile>) {
    this.files = files
    this.paths = new Set(paths)
    this.compiled = compiled
    this.aliases = readAliases(files)
  }

  load(path: string): Module {
    const loaded = this.modules.get(path)
    if (loaded) return loaded
    // Registered before running, so that circular imports receive the partial module.
    const exports: Module = {}
    this.modules.set(path, exports)
    if (path === contractPath) {
      // The content has already been completed: the strict rules of the build must not stop the preview.
      Object.assign(exports, contract, { parsePage: (page: unknown) => page, parseNavigation: (menus: unknown) => menus })
    } else if (path.endsWith('.json')) {
      const value: unknown = JSON.parse(this.files[path] ?? 'null')
      if (typeof value === 'object' && !Array.isArray(value)) Object.assign(exports, value)
      exports.default = value
    } else if (path.endsWith('.css')) {
      this.addStyle(path, this.files[path] ?? '')
      // Names stay as written: there is no other stylesheet to protect them from.
      if (path.endsWith('.module.css')) exports.default = new Proxy({}, { get: (_target, name) => (typeof name === 'string' ? name : undefined) })
    } else if (imagePattern.test(path)) {
      exports.default = this.createImage(path)
    } else {
      const compiled = this.compiled.get(path)
      if (!compiled) this.modules.set(path, this.createUnavailable(path))
      else this.execute(path, compiled, exports)
    }
    const module = this.modules.get(path)!
    if (!('__esModule' in module)) Object.defineProperty(module, '__esModule', { value: true })
    return module
  }

  /** Components can load others while they render, too late for the page head. The build also includes them in advance. */
  loadGlobs(): void {
    // The map grows during the loop, so modules loaded here are visited too.
    for (const path of this.modules.keys()) {
      if (!this.compiled.has(path)) continue
      for (const patterns of findReferences(this.files[path]).globs) {
        matchGlob(path, patterns, this.paths, this.aliases).filter((match) => this.compiled.has(match.path)).forEach((match) => this.load(match.path))
      }
    }
  }

  collectStyles(): { styles: SSRElement[]; usesTailwind: boolean } {
    const usesTailwind = this.css.some(({ text }) => tailwindImport.test(text))
    let hasImport = false
    const styles = this.css.map(({ text }) => {
      if (!usesTailwind || !(tailwindImport.test(text) || tailwindSyntax.test(text))) return { props: {}, children: text }
      // Projects made for Tailwind 3 name three layers that version 4 imports at once.
      const children = text.replace(tailwindBuildDirective, (_statement, directive: string, name: string) => {
        // All styles are compiled together, so a reference to another of them is not needed.
        if (directive !== 'reference') this.notify('style', `@${directive} ${name}`)
        return ''
      }).replace(/@tailwind\s+\w+\s*;?/g, () => {
        if (hasImport) return ''
        hasImport = true
        return '@import "tailwindcss";'
      })
      return { props: { type: 'text/tailwindcss' }, children }
    })
    return { styles, usesTailwind }
  }

  private execute(path: string, { code, css, scripts, skippedStyles }: CompiledFile, exports: Module): void {
    const env = { BASE_URL: '/', SITE: previewSite, MODE: 'production', PROD: true, DEV: false, SSR: true }
    let run: (...args: unknown[]) => void
    try {
      // Like a module, a static block has its own names and is strict. It also refuses `await` outside
      // functions, which cannot work here and which a function would take for an ordinary name.
      // Declared inside the block, so that a file with its own `require` is refused here and not while it runs.
      const names = 'const require = __require, exports = __exports;'
      run = new Function('__require', '__exports', '__glob', '__env', '__meta', `(class { static {${names}${code}\n} })`) as typeof run
    } catch {
      this.modules.set(path, this.createUnavailable(path))
      return
    }
    const required = new Map<string, Module>()
    const require = (specifier: string) => {
      const module = this.require(path, specifier)
      required.set(specifier, module)
      return module
    }
    run(
      require, exports,
      (patterns: string | string[], options?: GlobOptions) => this.glob(path, patterns, options), env, { env, url: `file:///${path}` },
    )
    // `export *` copies only known names, so a module that repeats an incomplete one is incomplete too.
    const missing = [...this.files[path].matchAll(/\bexport\s*\*\s*from\s*["']([^"']+)["']/g)]
      .map(([, specifier]) => this.incomplete.get(required.get(specifier) ?? {})).find((name) => name !== undefined)
    if (missing) this.modules.set(path, this.createIncomplete(missing, exports))
    css.forEach((text) => this.addStyle(path, text))
    skippedStyles.forEach((language) => this.notify('style', `${path} (${language})`))
    scripts.forEach((script, index) => {
      // Imports would need the bundler of the build. An empty script is not rendered.
      const isSupported = script.type === 'inline' && !hasImports(script.code)
      if (!isSupported) this.notify('script', path)
      this.scripts.set(`/${path}?astro&type=script&index=${index}&lang.ts`, isSupported
        ? compileScript(script.code, { transforms: ['typescript'], disableESTransforms: true }).code : '')
    })
  }

  private require(from: string, specifier: string): Module {
    if (specifier === 'astro/compiler-runtime') return this.compilerRuntime
    // The compiler asks for styles that have already been collected.
    if (specifier.includes('?astro&type=') || /^astro\/components\/.*\.css$/.test(specifier)) return {}
    const provided = this.createAstroModule(specifier)
    if (provided) return provided
    const path = resolveImport(from, specifier, this.paths, this.aliases)
    if (!path) return this.createUnavailable(specifier)
    if (/\?(raw|inline)$/.test(specifier) && this.files[path] === undefined) this.notify('module', specifier)
    if (/\?(raw|inline)$/.test(specifier)) return { __esModule: true, default: this.files[path] ?? '' }
    if (/\?url$/.test(specifier)) return { __esModule: true, default: sourceAssetPrefix + path }
    return this.load(path)
  }

  private glob(from: string, patterns: string | string[], { eager = false, import: name, query = '' }: GlobOptions = {}): Record<string, unknown> {
    const matches = matchGlob(from, [patterns].flat(), this.paths, this.aliases)
      // Unreadable Pages have been removed from the content.
      .filter(({ path }) => !path.endsWith('.json') || path in this.files)
    const suffix = typeof query === 'string' ? query : `?${Object.keys(query).join('&')}`
    const read = (path: string) => {
      const module = this.require(from, `/${path}${suffix}`)
      return name && name !== '*' ? module[name] : module
    }
    return Object.fromEntries(matches.map(({ path, key }) => [key, eager ? read(path) : async () => read(path)]))
  }

  /** Browser versions of the modules that Astro creates during the build. */
  private createAstroModule(specifier: string): Module | null {
    switch (specifier) {
      case 'astro:assets': {
        const image = htmlComponent(async ({ src, ...props }) => {
          const { address, width, height } = await readImage(src)
          const shown = Object.fromEntries(Object.entries(props).filter(([name]) => !imageOptions.includes(name)))
          return `<img${attributes({ src: address, width, height, loading: 'lazy', ...shown })}>`
        })
        const getImage = async ({ src, ...options }: Module) => ({ src: (await readImage(src)).address, attributes: {}, options, srcSet: { values: [], attribute: '' } })
        return { __esModule: true, Image: image, Picture: image, Font: htmlComponent(() => ''), getImage, inferRemoteSize: async () => ({}) }
      }
      case 'astro:content':
        this.notify('content', 'astro:content')
        return { __esModule: true, getCollection: async () => [], getEntry: async () => createPlaceholder(specifier), getEntries: async () => [], render: async () => ({ Content: htmlComponent(() => ''), headings: [], remarkPluginFrontmatter: {} }) }
      case 'astro:transitions': {
        const animation = () => ({})
        return { __esModule: true, ClientRouter: htmlComponent(() => ''), ViewTransitions: htmlComponent(() => ''), fade: animation, slide: animation }
      }
      default: return null
    }
  }

  /** Lets the rest of the page render when one of its modules cannot run in the browser. */
  private createUnavailable(name: string): Module {
    this.notify('module', name)
    if (name.endsWith('.css')) return {}
    return this.createIncomplete(name, {})
  }

  private createIncomplete(name: string, exports: Module): Module {
    const module = withPlaceholders(name, exports)
    this.incomplete.set(module, name)
    return module
  }

  private createImage(path: string): unknown {
    const details = { src: this.publicAddress(path), width: undefined, height: undefined, format: path.slice(path.lastIndexOf('.') + 1).toLowerCase() }
    const svg = path.endsWith('.svg') ? this.files[path] : undefined
    if (svg === undefined) return details
    // An imported SVG is both an image and a component.
    return Object.assign(htmlComponent((props) => svg.replace(/^[\s\S]*?<svg/, `<svg${attributes(props)}`)), details)
  }

  private addStyle(path: string, source: string): void {
    this.css.push({ path, text: this.resolveStyle(path, source, [path]) })
  }

  private resolveStyle(path: string, source: string, parents: string[]): string {
    // Unlike scripts, styles can name a file beside them without `./`.
    const resolve = (name: string) => resolveImport(path, `./${name}`, this.paths, this.aliases) ?? resolveImport(path, name, this.paths, this.aliases)
    return rewriteStyle(source, {
      importStyle: (specifier) => {
        const found = resolve(specifier)
        if (!found || this.files[found] === undefined) {
          this.notify('style', specifier)
          return null
        }
        return parents.includes(found) ? null : this.resolveStyle(found, this.files[found], [...parents, found])
      },
      resolveUrl: (address) => {
        const [file, suffix = ''] = address.split(/(?=[?#])/)
        return this.publicAddress(resolve(file) ?? joinPath(path, file)) + suffix
      },
    })
  }

  private publicAddress(path: string): string {
    return path.startsWith('public/') ? path.slice('public'.length) : sourceAssetPrefix + path
  }

  private notify(kind: PreviewNotice['kind'], name: string): void {
    if (!this.notices.some((notice) => notice.kind === kind && notice.name === name)) this.notices.push({ kind, name })
  }
}

interface GlobOptions { eager?: boolean; import?: string; query?: string | Record<string, unknown> }

/** Properties of Astro images that control their processing and are not HTML attributes. */
const imageOptions = [
  'densities', 'widths', 'quality', 'format', 'formats', 'fallbackFormat', 'pictureAttributes', 'inferSize', 'priority', 'layout', 'fit', 'position', 'background',
]

/** Accepts an address, an imported image, or the promise of one, as `import()` returns. */
async function readImage(source: unknown): Promise<{ address: string; width?: number; height?: number }> {
  const value = await source
  // Only one level: any property of a placeholder is another placeholder, without end.
  const image = typeof value === 'string' || hasAddress(value) ? value : await (value as { default?: unknown } | undefined)?.default
  if (typeof image === 'string') return { address: image }
  return hasAddress(image) ? { address: image.src, width: image.width, height: image.height } : { address: '' }
}

function hasAddress(value: unknown): value is { src: string; width?: number; height?: number } {
  return typeof (value as { src?: unknown } | null | undefined)?.src === 'string'
}
