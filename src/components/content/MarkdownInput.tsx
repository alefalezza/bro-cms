import { useRef } from 'react'
import { Bold, Heading, Italic, Link, List } from 'lucide-react'
import type { InputProps } from './FieldList'

const tools = [
  { label: 'Grassetto', Icon: Bold, before: '**', after: '**', sample: 'testo' },
  { label: 'Corsivo', Icon: Italic, before: '*', after: '*', sample: 'testo' },
  { label: 'Titolo', Icon: Heading, before: '\n\n## ', after: '\n\n', sample: 'Titolo' },
  { label: 'Elenco', Icon: List, before: '\n\n- ', after: '\n', sample: 'voce' },
  { label: 'Collegamento', Icon: Link, before: '[', after: '](/indirizzo/)', sample: 'testo' },
]

export function MarkdownInput({ input, value, onChange }: { input: InputProps; value: string; onChange(value: string): void }) {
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
      <div className="toolbar" role="toolbar" aria-label="Formattazione">
        {tools.map((tool) => <button type="button" className="btn-tool" key={tool.label} onClick={() => insert(tool)}><tool.Icon />{tool.label}</button>)}
      </div>
      <textarea {...input} ref={element} className="input" rows={12} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}
