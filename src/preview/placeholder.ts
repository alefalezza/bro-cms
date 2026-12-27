import { htmlComponent, isResult, runtime } from './astroRuntime'

/** Astro marks text that is ready to be written with a symbol of its own. */
const emptyHtml = Object(runtime.markHTMLString('')) as Record<symbol, unknown>

/**
 * Calls without arguments that still return a function. Astro calls a function that it has to show,
 * and again its result, so the chain must end with a value that it can write.
 */
const callableResults = 20

/**
 * Stands for something that exists only in the real build. The code that uses it is unknown,
 * so it must accept any use: rendered as a component it shows its name, while as a value it is
 * empty text, an empty list, and a function or object whose results are placeholders too.
 * Only a very long chain of calls without arguments ends with a value that cannot be called.
 */
export function createPlaceholder(name: string): unknown {
  const component = htmlComponent(() => `<div class="bro-preview-unavailable">${runtime.escapeHTML(name)}</div>`) as (...args: unknown[]) => unknown

  const create = (target: object, calls: number): unknown => {
    const placeholder: object = new Proxy(target, {
      get(_target, key) {
        switch (key) {
          case 'then': return undefined // It is not a promise.
          case 'length': return 0
          case 'isAstroComponentFactory': return true
          case 'moduleId': case 'propagation': return undefined
          case 'toString': case Symbol.toPrimitive: return () => ''
          case Symbol.iterator: return function* () {}
          default: return typeof key === 'symbol' ? emptyHtml[key] : placeholder
        }
      },
      apply: (_target, _this, args) => {
        if (isResult(args[0])) return component(...args)
        if (args.length > 0) return placeholder
        // The last result is an object, which Astro writes as empty text.
        return calls > 0 ? create(function () {}, calls - 1) : create({}, 0)
      },
      construct: () => placeholder,
    })
    return placeholder
  }

  // A regular function, because site code can also use it with `new`.
  return create(function () {}, callableResults)
}

/** Module whose missing exports are placeholders. */
export function withPlaceholders(name: string, exports: Record<string, unknown> = {}): Record<string, unknown> {
  const placeholder = createPlaceholder(name)
  return new Proxy(exports, {
    get: (target, key) => (key in target || typeof key === 'symbol' || key === 'then' ? Reflect.get(target, key) : key === '__esModule' ? true : placeholder),
  })
}
