import { findStyleImports } from './styles'

/** Prefix of files that Astro would process, unlike those in `public`, whose addresses are already final. */
export const sourceAssetPrefix = '/@bro-preview/'

export interface PathAliases {
  /** Pairs such as `@/*` and `src/*`, relative to the repository root. */
  patterns: [alias: string, target: string][]
}

const extensions = ['.ts', '.js', '.mjs', '.astro', '.tsx', '.jsx', '.json']

/** Finds the repository file that an import refers to. Returns null for packages and for files that do not exist. */
export function resolveImport(from: string, specifier: string, paths: ReadonlySet<string>, aliases: PathAliases): string | null {
  const [name] = specifier.split('?')
  return candidates(from, name, aliases).flatMap((path) => [
    path, ...extensions.map((extension) => path + extension), ...extensions.map((extension) => `${path}/index${extension}`),
    // TypeScript projects can import a `.ts` file with the extension it has after the build.
    ...(path.endsWith('.js') ? [`${path.slice(0, -3)}.ts`] : []),
  ]).find((path) => paths.has(path)) ?? null
}

function candidates(from: string, name: string, { patterns }: PathAliases): string[] {
  if (name.startsWith('/')) return [normalize(name)]
  if (name.startsWith('.')) return [joinPath(from, name)]
  return patterns.flatMap(([alias, target]) => {
    if (!alias.endsWith('*')) return alias === name ? [normalize(target)] : []
    const prefix = alias.slice(0, -1)
    return name.startsWith(prefix) ? [normalize(target.replace('*', name.slice(prefix.length)))] : []
  })
}

/** Joins a relative address to the directory of `from`. */
export function joinPath(from: string, relative: string): string {
  return normalize(`${from.slice(0, from.lastIndexOf('/') + 1)}${relative}`)
}

function normalize(path: string): string {
  const parts: string[] = []
  for (const part of path.split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  return parts.join('/')
}

interface CompilerConfig { extends?: string | string[]; compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } }

/** Local configurations named by `extends`; those of packages contain no aliases of the site. */
export function findExtendedConfigs(path: string, text: string): string[] {
  try {
    return [parseJsonWithComments(text).extends ?? []].flat().filter((name) => name.startsWith('.'))
      .map((name) => joinPath(path, name.endsWith('.json') ? name : `${name}.json`))
  } catch {
    return []
  }
}

/** Without a readable configuration, imports through aliases are reported as unavailable. */
export function readAliases(files: Readonly<Record<string, string>>): PathAliases {
  const { baseUrl, paths = {}, pathsDirectory = '' } = readPathOptions(files, 'tsconfig.json', [])
  const own = Object.entries(paths).flatMap(([alias, targets]) =>
    targets.map((target): [string, string] => [alias, normalize(`${baseUrl ?? pathsDirectory}/${target}`)]))
  // `baseUrl` also makes every address below it importable by name.
  return { patterns: baseUrl === undefined ? own : [...own, ['*', normalize(`${baseUrl}/*`)]] }
}

/** Directories are relative to the repository root. */
interface PathOptions { baseUrl?: string; paths?: Record<string, string[]>; pathsDirectory?: string }

/** Each option replaces the inherited one on its own, so `paths` can depend on the `baseUrl` of another file. */
function readPathOptions(files: Readonly<Record<string, string>>, path: string, visited: string[]): PathOptions {
  const text = files[path]
  if (text === undefined || visited.includes(path)) return {}
  try {
    const { baseUrl, paths } = parseJsonWithComments(text).compilerOptions ?? {}
    const options: PathOptions = {}
    for (const parent of findExtendedConfigs(path, text)) Object.assign(options, readPathOptions(files, parent, [...visited, path]))
    if (baseUrl !== undefined) options.baseUrl = joinPath(path, baseUrl)
    if (paths) Object.assign(options, { paths, pathsDirectory: joinPath(path, '.') })
    return options
  } catch {
    return {}
  }
}

function parseJsonWithComments(text: string): CompilerConfig {
  // Strings are matched first, because an alias such as "@/*" looks like the start of a comment.
  const strings = /"(?:\\.|[^"\\])*"/.source
  const withoutComments = text.replace(new RegExp(`${strings}|//.*|/\\*[\\s\\S]*?\\*/`, 'g'), (match) => (match[0] === '"' ? match : ''))
  return JSON.parse(withoutComments.replace(new RegExp(`${strings}|,(?=\\s*[}\\]])`, 'g'), (match) => (match[0] === '"' ? match : '')))
}

/** Files selected by one call of `import.meta.glob`, with the keys that Vite gives them. Patterns with `!` exclude files. */
export function matchGlob(from: string, patterns: string[], paths: Iterable<string>, aliases: PathAliases): { path: string; key: string }[] {
  // A file does not select itself.
  const available = [...paths].filter((path) => path !== from)
  const match = (pattern: string) => (pattern.startsWith('**') ? [pattern] : candidates(from, pattern, aliases)).flatMap((absolute) => {
    const matcher = globExpression(absolute)
    return available.filter((path) => matcher.test(path))
  })
  const excluded = new Set(patterns.filter((pattern) => pattern.startsWith('!')).flatMap((pattern) => match(pattern.slice(1))))
  return patterns.filter((pattern) => !pattern.startsWith('!')).flatMap((pattern) => match(pattern)
    .filter((path) => !excluded.has(path))
    .map((path) => ({ path, key: pattern.startsWith('.') ? relativePath(from, path) : `/${path}` })))
}

function globExpression(pattern: string): RegExp {
  let depth = 0
  const expression = pattern.replace(/\*\*\/|\*\*|[*{},.+^$()|[\]\\?]/g, (token) => {
    switch (token) {
      case '**/': return '(?:.*/)?'
      case '**': return '.*'
      case '*': return '[^/]*'
      case '{': depth += 1; return '(?:'
      case '}': if (depth === 0) return '\\}'; depth -= 1; return ')'
      case ',': return depth > 0 ? '|' : ','
      default: return `\\${token}`
    }
  })
  return new RegExp(`^${expression}${')'.repeat(depth)}$`)
}

function relativePath(from: string, path: string): string {
  const directory = from.split('/').slice(0, -1)
  const parts = path.split('/')
  let shared = 0
  while (shared < directory.length && directory[shared] === parts[shared]) shared += 1
  const up = directory.length - shared
  return `${up === 0 ? './' : '../'.repeat(up)}${parts.slice(shared).join('/')}`
}

/**
 * Import specifiers and the patterns of each glob call named by a source file. A textual search is enough:
 * a false match only downloads one file more.
 */
export function findReferences(source: string): { imports: string[]; globs: string[][] } {
  const imports = [...source.matchAll(/(?:\bfrom|\bimport|\bimport\s*\()\s*["']([^"'\n]+)["']/g)].map(([, specifier]) => specifier)
  const globs = [...source.matchAll(/import\.meta\.glob\s*(?:<[\s\S]*?>)?\s*\(\s*(\[[^\]]*\]|["'][^"']+["'])/g)]
    .map(([, argument]) => [...argument.matchAll(/["']([^"']+)["']/g)].map(([, pattern]) => pattern))
  return { imports: [...imports, ...findStyleImports(source)], globs }
}

/** Whether a script needs a bundler. Text such as `from "Rome"` is not an import. */
export function hasImports(script: string): boolean {
  return /(?:^|[;\n}])\s*import\s*["'{*\w]|\bimport\s*\(|(?:^|[;\n}])\s*export\b[^;\n]*\bfrom\b/.test(script)
}
