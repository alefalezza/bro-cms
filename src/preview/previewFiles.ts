import { findExtendedConfigs, findReferences, matchGlob, readAliases, resolveImport } from './moduleResolution'

export interface PreviewFiles {
  /** Text of every file needed to render Bro Pages, with drafts applied. */
  files: Record<string, string>
  /** Every path in the repository, to resolve images and to recognize missing files. */
  paths: string[]
}

/** Null marks a file that GitHub cannot return as text. */
export type ReadFiles = (paths: string[]) => Promise<Map<string, string | null>>

export const routePattern = /^src\/pages\/(?:.*\/)?\[\.\.\.broPage\]\.astro$/
const sourcePattern = /\.(astro|ts|js|mjs|tsx|jsx|json|css|svg)$/

/** Follows imports from the Bro route, so only the sources that a Page uses are downloaded. */
export async function collectPreviewFiles(paths: string[], content: ReadonlyMap<string, string>, read: ReadFiles): Promise<PreviewFiles> {
  const available = new Set([...paths, ...content.keys()])
  const files = new Map(content)
  const visited = new Set(content.keys())

  const load = async (requested: string[]): Promise<string[]> => {
    const missing = requested.filter((path) => available.has(path) && !visited.has(path))
    missing.forEach((path) => visited.add(path))
    if (missing.length === 0) return []
    const loaded = await read(missing)
    return missing.filter((path) => {
      const text = loaded.get(path)
      if (typeof text !== 'string') return false
      files.set(path, text)
      return true
    })
  }

  await load(['bro/config.json'])
  let configs = await load(['tsconfig.json'])
  while (configs.length > 0) configs = await load(configs.flatMap((path) => findExtendedConfigs(path, files.get(path)!)))
  const aliases = readAliases(Object.fromEntries(files))
  let level = await load(paths.filter((path) => routePattern.test(path)))
  while (level.length > 0) {
    const references = level.filter((path) => !path.endsWith('.json') && !path.endsWith('.svg')).flatMap((path) => {
      const { imports, globs } = findReferences(files.get(path)!)
      return [
        ...imports.flatMap((specifier) => [
          resolveImport(path, specifier, available, aliases),
          // Styles can name a file beside them without `./`.
          resolveImport(path, `./${specifier}`, available, aliases),
        ].filter((found) => found !== null && (sourcePattern.test(found) || specifier.endsWith('?raw')))),
        ...globs.flatMap((patterns) => matchGlob(path, patterns, available, aliases).map((match) => match.path)).filter((found) => sourcePattern.test(found)),
      ].filter((found) => found !== null)
    })
    level = await load([...new Set(references)])
  }
  return { files: Object.fromEntries(files), paths: [...available] }
}
