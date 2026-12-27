import type { AstroGlobal, SSRElement, SSRResult } from 'astro'
import * as runtime from 'astro/runtime/server/index.js'
import { previewSite } from './previewSite'

/** Astro component as a plain value, because its exact type is internal to Astro. */
type Component = object

/** The context that Astro gives to components while it builds a static page. */
export function createResult(address: string, params: Record<string, string | undefined>, styles: SSRElement[], scripts: Map<string, string>): SSRResult {
  const url = new URL(address, previewSite)
  const request = new Request(url)
  const response = { status: 200, statusText: 'OK', headers: new Headers() }
  const cookies = { get: () => undefined, has: () => false, set() {}, delete() {} }
  const result = {
    cancelled: false, base: '/', userAssetsBase: '', styles: new Set(styles), scripts: new Set(), links: new Set(),
    componentMetadata: new Map(), inlinedScripts: scripts, params, resolve: async (path: string) => path, response, request,
    renderers: [], clientDirectives: new Map(), compressHTML: false, partial: false, pathname: address, cookies,
    getServerIslandNameMap: async () => new Map(), trailingSlash: 'ignore', cspDestination: 'meta', shouldInjectCspMetaTags: false,
    _metadata: {
      hasHydrationScript: false, rendererSpecificHydrationScripts: new Set(), renderedScripts: new Set(), hasDirectives: new Set(),
      hasRenderedHead: false, headInTree: true, extraHead: [], extraStyleHashes: [], extraScriptHashes: [], propagators: new Set(),
      hasRenderedServerIslandRuntime: false, templateDepth: 0,
    },
    createAstro: (props: Record<string, unknown>, slots: Record<string, unknown> | null) => ({
      props, slots: createSlots(slots ?? {}), url, request, params, response, cookies, locals: {}, site: new URL(previewSite),
      // A static build without a cache provider accepts these calls and does nothing.
      logger: { info() {}, warn() {}, error() {}, debug() {} },
      cache: { enabled: false, set() {}, tags: [], options: {}, invalidate: async () => {} },
      generator: 'Astro', clientAddress: '', isPrerendered: true, originPathname: address, routePattern: '/[...broPage]',
      currentLocale: undefined, preferredLocale: undefined, preferredLocaleList: [], redirect: () => new Response(null),
    }) as unknown as AstroGlobal,
  }

  function createSlots(slots: Record<string, unknown>) {
    const render = async (name: string, args: unknown[] = []) => {
      const slot = slots[name]
      if (typeof slot !== 'function') return undefined
      // A slot can contain one function that receives the arguments.
      const content = args.length > 0 ? await (await slot(result))?.expressions?.[0] : undefined
      const rendered = typeof content === 'function' ? () => content(...args) : slot
      return runtime.renderSlotToString(ssrResult, rendered as Parameters<typeof runtime.renderSlotToString>[1])
    }
    return { ...slots, has: (name: string) => Boolean(slots[name]), render }
  }

  // Fields about caching, encryption, and content policy are not used by static rendering.
  const ssrResult = result as unknown as SSRResult
  return ssrResult
}

export async function renderRoute(result: SSRResult, component: unknown, props: Record<string, unknown>): Promise<string> {
  const html = await runtime.renderToString(result, component as Parameters<typeof runtime.renderToString>[1], props, {}, true)
  if (typeof html !== 'string') throw new Error('The page answered with a redirect')
  return html
}

/** Component that shows fixed HTML. */
export function htmlComponent(html: (props: Record<string, unknown>) => string | Promise<string>): Component {
  return runtime.createComponent(async (_result: SSRResult, props: Record<string, unknown>) =>
    runtime.renderTemplate`${runtime.unescapeHTML(await html(props))}`) as unknown as Component
}

export function isResult(value: unknown): boolean {
  return typeof value === 'object' && value !== null && 'createAstro' in value
}

/** Functions that compiled components import, adapted to a page without the build. */
export function createCompilerRuntime(createPlaceholder: (name: string) => unknown): Record<string, unknown> {
  const renderComponent = (result: SSRResult, name: string, component: unknown, props: Record<string, unknown>, slots: unknown) => {
    // Without the build nothing runs later in the browser or on a server: show every component now.
    const kept = Object.fromEntries(Object.entries(props).filter(([key]) => !/^(client|server):/.test(key)))
    const shown = 'client:only' in props ? createPlaceholder(name) : component
    return runtime.renderComponent(result, name, shown as Parameters<typeof runtime.renderComponent>[2], kept, slots as Parameters<typeof runtime.renderComponent>[4])
  }
  const createMetadata = () => ({ resolvePath: (path: string) => path, getPath: () => '', getExport: () => '' })
  return { ...runtime, render: runtime.renderTemplate, renderComponent, createMetadata }
}

export function attributes(values: Record<string, unknown>): string {
  return String(runtime.spreadAttributes(values))
}

export { runtime }
