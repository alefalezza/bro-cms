interface StyleRewriter {
  /** Returns the final text of an imported stylesheet, or null to leave the import out. */
  importStyle(specifier: string): string | null
  resolveUrl(address: string): string
}

// The compiler removes the space after `@import`, and the address can have quotes, `url()`, or both.
const importStatement = /@import\s*(?:url\(\s*(["']?)([^"')]+)\1\s*\)|(["'])([^"']+)\3)([^;]*)(?:;|$)/g
/** A quoted address can contain parentheses and the other quote, as in an embedded SVG. */
const urlValue = /url\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^"')\s][^)]*?))\s*\)/g

/** Finds each `url()`, with its complete text and its address. */
export function findUrls(css: string): { text: string; address: string; index: number }[] {
  return [...css.matchAll(urlValue)].map((match) => ({ text: match[0], address: match[1] ?? match[2] ?? match[3], index: match.index }))
}

export function isExternal(address: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(address)
}

export function findStyleImports(source: string): string[] {
  return [...withoutComments(source).matchAll(importStatement)].map((match) => match[2] ?? match[4]).filter((specifier) => !isExternal(specifier))
}

/** Includes imported stylesheets and rewrites relative addresses, keeping the result valid on its own. */
export function rewriteStyle(source: string, { importStyle, resolveUrl }: StyleRewriter): string {
  const external: string[] = []
  const included = withoutComments(source).replace(importStatement, (statement, _quote, address, _otherQuote, name, conditions: string) => {
    const specifier: string = address ?? name
    // Browsers ignore imports that follow a rule, so those that remain go first.
    if (isExternal(specifier) || /^tailwindcss(\/|$)/.test(specifier)) {
      external.push(statement.endsWith(';') ? statement : `${statement};`)
      return ''
    }
    const text = importStyle(specifier)
    if (text === null) return ''
    const inner = text.replace(importStatement, (nested) => { external.push(nested); return '' })
    return applyConditions(inner, conditions.trim())
  })
  const rewritten = included.replace(urlValue, (match) => {
    const [{ address }] = findUrls(match)
    return !address || isExternal(address) || /^[/#]/.test(address) ? match : `url("${resolveUrl(address)}")`
  })
  return external.join('\n') + rewritten
}

/** An import can depend on a layer, on supported features, and on the media, in this order. */
function applyConditions(css: string, conditions: string): string {
  const [, layer, layerName, supports, media] = /^(layer(?:\(([^)]*)\))?)?\s*(supports\((?:[^()]|\([^()]*\))*\))?\s*(.*)$/s.exec(conditions) ?? []
  let result = css
  if (layer) result = `@layer ${layerName ?? ''} {\n${result}\n}`
  if (supports) result = `@supports ${supports.slice('supports'.length)} {\n${result}\n}`
  if (media) result = `@media ${media} {\n${result}\n}`
  return result
}

function withoutComments(css: string): string {
  // Strings are matched first, because a pattern such as "../*.js" looks like the start of a comment.
  return css.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\//g, (match) => (match.startsWith('/*') ? '' : match))
}
