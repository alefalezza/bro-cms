import {
  commandsCtx, Editor, editorViewCtx, editorViewOptionsCtx, defaultValueCtx, parserCtx, preserveSourceCtx, remarkStringifyOptionsCtx, rootCtx, serializerCtx, type CmdKey,
} from '@milkdown/kit/core'
import type { Ctx, MilkdownPlugin } from '@milkdown/kit/ctx'
import { history, redoCommand, undoCommand } from '@milkdown/kit/plugin/history'
import * as commonmark from '@milkdown/kit/preset/commonmark'
import * as gfm from '@milkdown/kit/preset/gfm'
import type { Node } from '@milkdown/kit/prose/model'
import { AllSelection, Plugin, Selection, TextSelection, type EditorState } from '@milkdown/kit/prose/state'
import { sinkListItem } from '@milkdown/kit/prose/schema-list'
import { $prose, $view, getMarkdown } from '@milkdown/kit/utils'
import { simplifyTables } from './pastedTables'
import { cleanPastedText, rememberCopy } from './pastedText'

/** What is needed to read and write Markdown. */
const conversion: MilkdownPlugin[] = [
  commonmark.schema,
  gfm.schema,
  // It would write `<br />` in the file for every empty line.
  commonmark.remarkPlugins.filter((plugin) => !([commonmark.remarkPreserveEmptyLinePlugin].flat() as MilkdownPlugin[]).includes(plugin)),
  gfm.remarkPlugins,
].flat()

/** A developer finds an image by its text or its address: the image itself is on the Site, not here. */
const imageView = $view(commonmark.imageSchema.node, () => (node) => {
  const dom = document.createElement('span')
  dom.className = 'rich-text-image'
  dom.textContent = `Immagine: ${node.attrs.alt || node.attrs.src}`
  return { dom }
})

/**
 * Without the rules that turn typed symbols into formats: "2024. " would start a list. Without the keys of
 * tables, and with other keys for nested lists, because Tab leaves the editor.
 */
const editing: MilkdownPlugin[] = [
  commonmark.commands, commonmark.keymap,
  // The identifiers of headings could be the same as others in the page of Bro.
  commonmark.prosePlugins.filter((plugin) => plugin !== commonmark.syncHeadingIdPlugin),
  gfm.commands, gfm.strikethroughKeymap, gfm.prosePlugins, gfm.pasteRules,
  history, imageView, cleanPastedText,
].flat()

function configure(ctx: Ctx) {
  // As in the guide.
  ctx.update(remarkStringifyOptionsCtx, (options) => ({ ...options, bullet: '-' as const, rule: '-' as const }))
  ctx.set(commonmark.headingIdGenerator.key, () => '')
  // New lists have no blank lines, which the Site would show as wider spaces.
  ctx.update(gfm.extendListItemSchemaForTask.key, (schema) => (context) => {
    const item = schema(context)
    return { ...item, attrs: { ...item.attrs, spread: { default: false, validate: 'boolean' } } }
  })
}

/** Converts a text to the model of the editor and back. */
export async function createConverter(): Promise<(markdown: string) => string> {
  const editor = await Editor.make().enableView(false).config(configure).use(conversion).create()
  return (markdown) => editor.action((ctx) => {
    const document = ctx.get(parserCtx)(markdown)
    document.descendants((node) => {
      if (node.type.name === 'table') checkCells(node)
    })
    return ctx.get(serializerCtx)(document)
  })
}

/** The Site hides the cells beyond the header, but the first edit of the table would show them. */
function checkCells(table: Node) {
  table.forEach((row) => {
    if (row.childCount !== table.firstChild!.childCount) throw new Error('The rows of a table have different lengths')
  })
}

const containers = new Set(['paragraph', 'heading', 'blockquote', 'bullet_list', 'ordered_list', 'list_item', 'hardbreak'])

/** Whether nothing would be visible on the Site, except for example the dot of a list. */
function isEmpty(document: Node): boolean {
  let hasContent = document.textContent.trim() !== ''
  document.descendants((node) => { if (!node.isText && !containers.has(node.type.name)) hasContent = true })
  return !hasContent
}

export interface Format extends gfm.GfmFormat {
  isInTable: boolean
  /** Whether the point of the list can go inside the previous one. */
  canIndent: boolean
}

function readFormat(ctx: Ctx, state: EditorState): Format {
  const { $from } = state.selection
  return {
    ...gfm.getGfmFormat(ctx, state),
    isInTable: Array.from({ length: $from.depth }, (_none, depth) => $from.node(depth)).some(({ type }) => type.name === 'table'),
    canIndent: sinkListItem(state.schema.nodes.list_item)(state),
  }
}

export interface TextEditor {
  bold(): void
  italic(): void
  /** Turns a heading of the same level into a paragraph. */
  heading(level: 2 | 3): void
  bulletList(): void
  orderedList(): void
  quote(): void
  /** Moves a point of a list inside the previous one, or out of it. */
  indent(): void
  outdent(): void
  undo(): void
  redo(): void
  /** Without a selection, changes the link at the cursor or inserts a new one with this text. False when the address is not safe. */
  setLink(href: string, text: string): boolean
  removeLink(): void
  focus(): void
  /** Applies again the attributes of the element. */
  refresh(): void
  destroy(): void
}

interface TextEditorOptions {
  root: HTMLElement
  markdown: string
  attributes(): Record<string, string>
  /** Called at once for every change, so that nothing is lost when the User leaves. */
  onChange(markdown: string): void
  /** The formats at the cursor, at the beginning and whenever it moves. */
  onFormat(format: Format): void
}

export async function createTextEditor({ root, markdown, attributes, onChange, onFormat }: TextEditorOptions): Promise<TextEditor> {
  let reported = markdown
  const watcher = $prose((ctx) => new Plugin({
    view: () => ({
      update(view, previous) {
        if (view.state === previous) return
        onFormat(readFormat(ctx, view.state))
        if (view.state.doc.eq(previous.doc)) return
        const written = getMarkdown()(ctx)
        const next = written === markdown ? markdown : isEmpty(view.state.doc) ? '' : written.trimEnd().replace(/^\n+/, '')
        if (next === reported) return
        reported = next
        onChange(next)
      },
    }),
  }))
  const editor = await Editor.make()
    .config((ctx) => {
      configure(ctx)
      ctx.set(rootCtx, root)
      ctx.set(defaultValueCtx, markdown)
      // The parts that were not touched are written as they were.
      ctx.set(preserveSourceCtx, true)
      ctx.update(editorViewOptionsCtx, (options) => ({ ...options, attributes, transformCopied: rememberCopy, transformPastedHTML: simplifyTables }))
      ctx.update(commonmark.listItemKeymap.key, (keys) => ({
        ...keys,
        SinkListItem: { ...keys.SinkListItem, shortcuts: 'Mod-]' },
        LiftListItem: { ...keys.LiftListItem, shortcuts: 'Mod-[' },
      }))
    })
    .use(conversion).use(editing).use(watcher)
    .create()

  const { ctx } = editor
  const view = ctx.get(editorViewCtx)
  const format = () => readFormat(ctx, view.state)
  const call = <T>(command: { key: CmdKey<T> }, payload?: T) => ctx.get(commandsCtx).call(command.key, payload)
  /** The commands for blocks read the text at the ends, which the selection of the whole document does not have. */
  const selectText = () => {
    const { doc, selection, tr } = view.state
    if (selection instanceof AllSelection) view.dispatch(tr.setSelection(TextSelection.between(doc.resolve(0), doc.resolve(doc.content.size))))
  }
  const callOnBlocks = <T>(command: { key: CmdKey<T> }, payload?: T) => {
    selectText()
    call(command, payload)
  }
  /** The points of a list are paragraphs: a heading would be inside the point before it. */
  const toggleList = (command: { key: CmdKey<unknown> }) => {
    selectText()
    const { doc, schema, selection: { from, to }, tr } = view.state
    doc.nodesBetween(from, to, (node, position, parent) => {
      // One already in a list stays as it was written.
      if (node.type.name === 'heading' && parent?.type.name !== 'list_item') tr.setNodeMarkup(position, schema.nodes.paragraph, {})
    })
    if (tr.docChanged) view.dispatch(tr)
    call(command)
  }
  // The text could start with an image or a divider, which would be selected and replaced by the first letter.
  const start = Selection.findFrom(view.state.doc.resolve(0), 1, true)
  if (start) view.dispatch(view.state.tr.setSelection(start))
  onFormat(format())

  return {
    bold: () => { call(commonmark.toggleStrongCommand) },
    italic: () => { call(commonmark.toggleEmphasisCommand) },
    heading: (level) => {
      selectText()
      if (format().headingLevel === level) call(commonmark.turnIntoTextCommand)
      else call(commonmark.wrapInHeadingCommand, level)
    },
    bulletList: () => toggleList(commonmark.toggleBulletListCommand),
    orderedList: () => toggleList(commonmark.toggleOrderedListCommand),
    quote: () => { callOnBlocks(commonmark.toggleBlockquoteCommand) },
    indent: () => { callOnBlocks(commonmark.sinkListItemCommand) },
    outdent: () => { callOnBlocks(commonmark.liftListItemCommand) },
    undo: () => { call(undoCommand) },
    redo: () => { call(redoCommand) },
    setLink: (href, text) => call(commonmark.setLinkCommand, { href, text }),
    removeLink: () => { call(commonmark.removeLinkCommand) },
    focus: () => view.focus(),
    refresh: () => view.setProps({ attributes }),
    destroy: () => { void editor.destroy() },
  }
}
