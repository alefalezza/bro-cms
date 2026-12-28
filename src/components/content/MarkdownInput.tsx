import { useEffect, useRef, useState } from 'react'
import { Bold, Code, Heading2, Italic, Link, List } from 'lucide-react'
import type { InputProps } from './FieldList'
import { Toolbar } from './Toolbar'

interface MarkdownInputProps { input: InputProps; value: string; onChange(value: string): void }

/** Large, so it is downloaded only for the first formatted text. */
async function loadVisualEditor() {
  const [{ VisualEditor }, { createConverter }, { isPreserved }] = await Promise.all([
    import('./VisualEditor'), import('../../richText/textEditor'), import('../../richText/preservation'),
  ])
  const convert = await createConverter()
  return { VisualEditor, canKeep: (markdown: string) => isPreserved(markdown, convert) }
}
type VisualModule = Awaited<ReturnType<typeof loadVisualEditor>>
let loading: Promise<VisualModule> | undefined

/** Edits a formatted text by showing the result or, for texts that would change and for those who prefer it, its Markdown. */
export function MarkdownInput({ input, value, onChange }: MarkdownInputProps) {
  const [visual, setVisual] = useState<VisualModule | 'loading' | 'failed'>('loading')
  /** The last text known to this field, and how many times it was replaced from outside. */
  const [text, setText] = useState({ value, replacements: 0 })
  /** Null until the text can be examined. */
  const [mode, setMode] = useState<'visual' | 'markdown' | null>(null)
  const [isChosen, setIsChosen] = useState(false)
  /** Whether the next field to appear takes the place of the one in use. */
  const [shouldFocus, setShouldFocus] = useState(false)

  /** Whether the visual editor would change the text. */
  const [isRefused, setIsRefused] = useState(false)

  const examine = (module: VisualModule, markdown: string) => {
    const canKeep = module.canKeep(markdown)
    setIsRefused(!canKeep)
    setMode(canKeep ? 'visual' : 'markdown')
  }

  // Another item of a list has taken this place, or a change has been discarded.
  if (value !== text.value) {
    setText({ value, replacements: text.replacements + 1 })
    setShouldFocus(false)
    if (typeof visual === 'object' && !(isChosen && mode === 'markdown')) examine(visual, value)
  }

  const latest = useRef({ value, id: input.id })
  useEffect(() => { latest.current = { value, id: input.id } })
  useEffect(() => {
    let isClosed = false
    loading ??= loadVisualEditor()
    loading.then((module) => {
      if (isClosed) return
      setVisual(module)
      setShouldFocus(document.activeElement?.id === latest.current.id)
      examine(module, latest.current.value)
    }, (error) => {
      console.error('Visual editor not loaded:', error)
      // The next text that is opened tries again.
      loading = undefined
      if (!isClosed) fail()
    })
    return () => { isClosed = true }
  }, [])

  // While the User writes Markdown, only at the pauses: a long text takes too much time for every letter.
  useEffect(() => {
    if (mode !== 'markdown' || typeof visual !== 'object') return
    const timer = setTimeout(() => setIsRefused(!visual.canKeep(value)), 300)
    return () => clearTimeout(timer)
  }, [mode, visual, value])

  const fail = () => {
    setVisual('failed')
    setMode('markdown')
  }
  const change = (next: string) => {
    setText((current) => ({ ...current, value: next }))
    onChange(next)
  }
  const choose = (next: 'visual' | 'markdown') => {
    if (next === 'visual' && typeof visual === 'object' && !visual.canKeep(value)) return setIsRefused(true)
    setIsChosen(true)
    setShouldFocus(true)
    setMode(next)
  }

  if (mode === 'visual' && typeof visual === 'object') {
    return (
      <visual.VisualEditor
        key={text.replacements} input={input} initialValue={value} shouldFocus={shouldFocus}
        onChange={change} onMarkdown={() => choose('markdown')} onFailure={(error) => { console.error('Visual editor not created:', error); fail() }}
      />
    )
  }
  return (
    <MarkdownText
      input={input} value={value} isReadOnly={mode === null} shouldFocus={shouldFocus} onChange={change}
      onVisual={typeof visual === 'object' && !isRefused ? () => choose('visual') : undefined}
      note={
        visual === 'failed' ? 'L’editor visuale non è disponibile: puoi scrivere in Markdown.'
          : isRefused ? 'Questo testo contiene elementi, come l’HTML, che l’editor visuale non può conservare: si modifica in Markdown.' : null
      }
    />
  )
}

const tools = [
  { label: 'Grassetto', Icon: Bold, before: '**', after: '**', sample: 'testo' },
  { label: 'Corsivo', Icon: Italic, before: '*', after: '*', sample: 'testo' },
  { label: 'Titolo', Icon: Heading2, before: '\n\n## ', after: '\n\n', sample: 'Titolo' },
  { label: 'Elenco', Icon: List, before: '\n\n- ', after: '\n', sample: 'voce' },
  { label: 'Collegamento', Icon: Link, before: '[', after: '](/indirizzo/)', sample: 'testo' },
]

interface MarkdownTextProps extends MarkdownInputProps {
  isReadOnly: boolean
  shouldFocus: boolean
  note: string | null
  /** Absent when the visual editor cannot be used. */
  onVisual?: () => void
}

function MarkdownText({ input, value, onChange, isReadOnly, shouldFocus, note, onVisual }: MarkdownTextProps) {
  const element = useRef<HTMLTextAreaElement>(null)

  const insert = ({ before, after, sample }: (typeof tools)[number]) => {
    const { selectionStart: start, selectionEnd: end } = element.current!
    const selected = value.slice(start, end) || sample
    // Blank lines separate blocks, but are not needed at the beginning of the text.
    const prefix = start === 0 ? before.trimStart() : before
    onChange(value.slice(0, start) + prefix + selected + after + value.slice(end))
    // Restore the selection after React has updated the text.
    requestAnimationFrame(() => {
      // Before the focus, which scrolls to the caret: the update has moved it to the end of the text.
      element.current?.setSelectionRange(start + prefix.length, start + prefix.length + selected.length)
      element.current?.focus()
    })
  }

  return (
    <div>
      <Toolbar>
        {tools.map((tool) => <button type="button" className="btn-tool" key={tool.label} disabled={isReadOnly} onClick={() => insert(tool)}><tool.Icon />{tool.label}</button>)}
        {onVisual && <button type="button" className="btn-tool" aria-pressed onClick={onVisual}><Code />Markdown</button>}
      </Toolbar>
      <textarea
        {...input} ref={element} className="input" rows={8} value={value} readOnly={isReadOnly} autoFocus={shouldFocus}
        onChange={(event) => onChange(event.target.value)}
      />
      {note && <p className="secondary">{note}</p>}
    </div>
  )
}
