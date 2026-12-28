import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Bold, Check, Code, Heading2, Heading3, Italic, Link, List, ListIndentDecrease, ListIndentIncrease, ListOrdered, Quote, Redo2, Undo2, Unlink, X } from 'lucide-react'
import { createTextEditor, type Format, type TextEditor } from '../../richText/textEditor'
import { useContent } from './contentContext'
import { AddressInput, type InputProps } from './FieldList'
import { Toolbar } from './Toolbar'

interface VisualEditorProps {
  input: InputProps
  /** The text when the editor opens. To replace it, the parent creates another editor. */
  initialValue: string
  shouldFocus: boolean
  onChange(value: string): void
  onMarkdown(): void
  onFailure(error: unknown): void
}

interface Tool {
  label: string
  Icon: typeof Bold
  run(editor: TextEditor): void
  /** Absent for actions that are not formats. */
  isActive?(format: Format): boolean
  isAvailable?(format: Format): boolean
}
const isInList = ({ list }: Format) => list !== null
const isText = ({ block }: Format) => block !== 'code_block'
const isOutsideTable = ({ isInTable }: Format) => !isInTable

const tools: Tool[] = [
  { label: 'Grassetto', Icon: Bold, run: (editor) => editor.bold(), isActive: ({ strong }) => strong, isAvailable: isText },
  { label: 'Corsivo', Icon: Italic, run: (editor) => editor.italic(), isActive: ({ emphasis }) => emphasis, isAvailable: isText },
  { label: 'Titolo', Icon: Heading2, run: (editor) => editor.heading(2), isActive: ({ headingLevel }) => headingLevel === 2, isAvailable: (format) => !isInList(format) && isOutsideTable(format) },
  { label: 'Sottotitolo', Icon: Heading3, run: (editor) => editor.heading(3), isActive: ({ headingLevel }) => headingLevel === 3, isAvailable: (format) => !isInList(format) && isOutsideTable(format) },
  { label: 'Elenco', Icon: List, run: (editor) => editor.bulletList(), isActive: ({ list }) => list === 'bullet', isAvailable: isOutsideTable },
  { label: 'Elenco numerato', Icon: ListOrdered, run: (editor) => editor.orderedList(), isActive: ({ list }) => list === 'ordered', isAvailable: isOutsideTable },
  { label: 'Riduci rientro', Icon: ListIndentDecrease, run: (editor) => editor.outdent(), isAvailable: isInList },
  { label: 'Aumenta rientro', Icon: ListIndentIncrease, run: (editor) => editor.indent(), isAvailable: ({ canIndent }) => canIndent },
  { label: 'Citazione', Icon: Quote, run: (editor) => editor.quote(), isActive: ({ blockquote }) => blockquote, isAvailable: isOutsideTable },
]
const historyTools: Tool[] = [
  { label: 'Annulla', Icon: Undo2, run: (editor) => editor.undo() },
  { label: 'Ripeti', Icon: Redo2, run: (editor) => editor.redo() },
]

/** Shows a formatted text as it will look, and reports it as Markdown. */
export function VisualEditor({ input, initialValue, shouldFocus, onChange, onMarkdown, onFailure }: VisualEditorProps) {
  const root = useRef<HTMLDivElement>(null)
  const [editor, setEditor] = useState<TextEditor | null>(null)
  const [format, setFormat] = useState<Format | null>(null)
  const [isLinking, setIsLinking] = useState(false)

  /** What the editor needs now: it is created only once. */
  const latest = useRef({ initialValue, shouldFocus, onChange, onFailure, attributes: {} as Record<string, string> })
  useEffect(() => {
    const attributes: Record<string, string> = {
      // A div has no `label` of its own, but can take its name from the one of the field.
      id: input.id, class: 'input rich-text', role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': `${input.id}-label`,
      'aria-invalid': String(input['aria-invalid']), ...(input['aria-describedby'] && { 'aria-describedby': input['aria-describedby'] }),
    }
    const isChanged = JSON.stringify(attributes) !== JSON.stringify(latest.current.attributes)
    latest.current = { initialValue, shouldFocus, onChange, onFailure, attributes }
    if (isChanged) editor?.refresh()
  })

  useEffect(() => {
    // Every run has an element of its own, because an editor is removed later than the next one is created.
    const element = root.current!.appendChild(document.createElement('div'))
    let isClosed = false
    let created: TextEditor | undefined
    createTextEditor({
      root: element, markdown: latest.current.initialValue, attributes: () => latest.current.attributes,
      onChange: (markdown) => latest.current.onChange(markdown),
      onFormat: (next) => {
        setFormat(next)
        // The User has returned to the text, or the link has been applied.
        setIsLinking(false)
      },
    }).then((opened) => {
      if (isClosed) return opened.destroy()
      created = opened
      opened.refresh()
      setEditor(opened)
      if (latest.current.shouldFocus) opened.focus()
    }).catch((error) => { if (!isClosed) latest.current.onFailure(error) })
    return () => {
      isClosed = true
      created?.destroy()
      element.remove()
    }
  }, [])

  const isCode = format !== null && !isText(format)
  return (
    <div>
      <Toolbar
        below={isLinking && editor && <LinkForm editor={editor} current={format?.link?.href ?? ''} onClose={() => { setIsLinking(false); editor.focus() }} />}
      >
        {tools.map(({ label, Icon, run, isActive, isAvailable }) => {
          // Not `disabled`, so that the arrow keys still reach the button and the toolbar does not change.
          const isUnavailable = format !== null && isAvailable?.(format) === false
          return (
            <button
              type="button" className="btn-tool" key={label} aria-label={label} title={label}
              aria-pressed={isActive && format !== null && isActive(format)} aria-disabled={isUnavailable || undefined}
              onClick={() => { if (editor && !isUnavailable) { run(editor); editor.focus() } }}
            ><Icon /></button>
          )
        })}
        <button
          type="button" className="btn-tool" aria-label="Collegamento" title="Collegamento" aria-pressed={Boolean(format?.link)} aria-expanded={isLinking}
          aria-disabled={isCode || undefined} onClick={() => { if (!isCode) setIsLinking(!isLinking) }}
        ><Link /></button>
        {historyTools.map(({ label, Icon, run }) => (
          <button type="button" className="btn-tool" key={label} aria-label={label} title={label} onClick={() => { if (editor) run(editor) }}><Icon /></button>
        ))}
        <button type="button" className="btn-tool" aria-pressed={false} onClick={onMarkdown}><Code />Markdown</button>
      </Toolbar>
      <div ref={root} />
    </div>
  )
}

/** Asks where the selected text leads. It is not a dialog, so that the text stays visible. */
function LinkForm({ editor, current, onClose }: { editor: TextEditor; current: string; onClose(): void }) {
  const { view } = useContent()
  const [address, setAddress] = useState(current)
  const [isRefused, setIsRefused] = useState(false)

  const apply = () => {
    const title = view.pages.find((page) => page.address === address)?.title
    if (address && editor.setLink(address, title || address)) onClose()
    else setIsRefused(true)
  }
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault()
      apply()
    }
    if (event.key === 'Escape') onClose()
  }

  return (
    <div className="link-form" role="group" aria-label="Collegamento" onKeyDown={handleKey}>
      <AddressInput
        input={{ 'aria-label': 'Indirizzo del collegamento', 'aria-invalid': isRefused, autoFocus: true }} value={address}
        onChange={(next) => { setAddress(next); setIsRefused(false) }}
      />
      {isRefused && <span className="field-problem" role="alert">Scrivi un indirizzo valido.</span>}
      <div className="actions">
        <button type="button" className="btn-primary" onClick={apply}><Check />Applica</button>
        {current && <button type="button" className="btn-secondary" onClick={() => { editor.removeLink(); onClose() }}><Unlink />Togli collegamento</button>}
        <button type="button" className="btn-secondary" onClick={onClose}><X />Chiudi</button>
      </div>
    </div>
  )
}
