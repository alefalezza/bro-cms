import { Fragment, Slice, type Mark, type Node } from '@milkdown/kit/prose/model'
import { $pasteRule } from '@milkdown/kit/utils'
import { sanitizeLinkHref } from '@milkdown/kit/preset/commonmark'

const formats = new Set(['strong', 'emphasis', 'link'])
const contents = new Set([
  'text', 'hardbreak', 'paragraph', 'heading', 'blockquote', 'bullet_list', 'ordered_list', 'list_item',
  'table', 'table_header_row', 'table_row', 'table_header', 'table_cell',
])

let copied: Slice | null = null

/** What is moved inside Bro keeps everything, also what only a developer can write, such as an image. */
export function rememberCopy(slice: Slice): Slice {
  copied = slice
  return slice
}

/** Keeps the formats that the buttons offer, and tables. */
export const cleanPastedText = $pasteRule(() => ({
  run: (slice, view) => {
    // The clipboard changes some details, such as the title of an image, so the original is used.
    if (copied && outline(slice) === outline(copied)) {
      // Every editor has a schema of its own, and accepts only the nodes made with it.
      return Slice.fromJSON(view.state.schema, copied.toJSON())
    }
    const content = cleanAll(slice.content)
    // What was removed can leave less depth at the ends.
    const { openStart, openEnd } = Slice.maxOpen(content)
    return new Slice(content, Math.min(slice.openStart, openStart), Math.min(slice.openEnd, openEnd))
  },
}))

/** The texts with their formats and the types of all the nodes, in order. */
function outline({ content }: Slice): string {
  const parts: string[] = []
  content.descendants((node) => { parts.push(`<${node.type.name} ${node.attrs.src ?? ''}>`, node.text ?? '', ...node.marks.map(({ type, attrs }) => `<${type.name} ${attrs.href ?? ''}>`)) })
  return parts.join('')
}

function cleanAll(content: Fragment): Fragment {
  const nodes: Node[] = []
  content.forEach((node, _offset, index) => {
    for (const cleaned of clean(node)) {
      // The space after an image that was at the beginning.
      const isAfterRemoved = index > 0 && nodes.length === 0 && cleaned.isText
      const start = isAfterRemoved ? cleaned.text!.length - cleaned.text!.trimStart().length : 0
      if (start === 0) nodes.push(cleaned)
      else if (start < cleaned.text!.length) nodes.push(cleaned.cut(start))
    }
  })
  return Fragment.fromArray(nodes)
}

function clean(node: Node): Node[] {
  const { nodes } = node.type.schema
  const marks = node.marks.filter(isKept)
  if (node.isText) return [node.mark(marks)]
  const content = cleanAll(node.content)
  if (node.type.name === 'code_block') return [nodes.paragraph.create(null, content)]
  if (!contents.has(node.type.name)) return content.content.slice()
  // The title of the Page is the only one of the first level, and the buttons offer two others.
  if (node.type.name === 'heading') return [node.type.create({ ...node.attrs, level: node.attrs.level <= 2 ? 2 : 3 }, content)]
  // A quote or an item that contained only an image or a divider disappears with it.
  if ((node.type.name === 'list_item' || node.type.name === 'blockquote') && !content.textBetween(0, content.size).trim()) return []
  const attrs = node.type.name === 'list_item' ? { ...node.attrs, checked: null } : node.attrs
  if (node.type.validContent(content)) return [node.type.create(attrs, content, marks)]
  const isCell = node.type.name === 'table_cell' || node.type.name === 'table_header'
  const completed = content.size > 0 || isCell ? node.type.createAndFill(attrs, content, marks) : null
  return completed ? [completed] : content.content.slice()
}

function isKept(mark: Mark): boolean {
  return formats.has(mark.type.name) && (mark.type.name !== 'link' || sanitizeLinkHref(mark.attrs.href) !== '')
}
