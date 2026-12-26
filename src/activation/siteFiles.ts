/** Contents of the files under `site/`, which Bro copies into activated repositories. */
const sources = import.meta.glob<string>('../../site/**/*', { query: '?raw', import: 'default', eager: true })

const files = new Map(Object.entries(sources).map(([path, content]) => [path.slice('../../site/'.length), content]))

export function siteFile(path: string): string {
  const content = files.get(path)
  if (content === undefined) throw new Error(`Missing site file: ${path}`)
  return content
}

export function siteFilesUnder(directory: string): string[] {
  return [...files.keys()].filter((path) => path.startsWith(directory))
}
