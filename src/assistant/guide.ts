import type { KnowledgeDocument } from 'bro-ai-assistant'

const chapters = import.meta.glob<string>('../../doc/[0-9]*.md', { query: '?raw', import: 'default', eager: true })

/** The guide of Bro, which the model reads one chapter at a time. */
export const guide: KnowledgeDocument[] = Object.entries(chapters).sort(([a], [b]) => a.localeCompare(b)).map(([path, text]) => ({
  id: path.split('/').at(-1)!.replace(/\.md$/, ''),
  title: /^# (.+)$/m.exec(text)?.[1] ?? path,
  load: () => text,
}))
