import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2, X } from 'lucide-react'
import type { Section } from '../../../site/bro/astro/contract'
import { initialValues, type PageProblem } from '../../content/pageDocument'
import { useContent } from './contentContext'
import { countText, problemText } from './contentText'
import { FieldList } from './FieldList'
import { useMoveFocus } from './useMoveFocus'

interface SectionListProps {
  label: string
  sections: Section[]
  problems: PageProblem[]
  onChange(sections: Section[]): void
}

export function SectionList({ label, sections, problems, onChange }: SectionListProps) {
  const { view: { definition } } = useContent()
  const [isChoosing, setIsChoosing] = useState(false)
  const { container, focus } = useMoveFocus<HTMLElement>()
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())

  const toggle = (id: string) => {
    const next = new Set(openIds)
    if (!next.delete(id)) next.add(id)
    setOpenIds(next)
  }
  const add = (type: string) => {
    const fields = definition.sections.find((candidate) => candidate.type === type)?.fields ?? []
    const id = crypto.randomUUID().slice(0, 8)
    onChange([...sections, { ...initialValues(fields), id, type }])
    setOpenIds(new Set([...openIds, id]))
    setIsChoosing(false)
    focus(`[data-section="${id}"] .section-toggle`)
  }
  const move = (index: number, offset: number) =>
    onChange(sections.filter((_section, position) => position !== index).toSpliced(index + offset, 0, sections[index]))

  return (
    <section ref={container} className="area" aria-label={label}>
      <h4>{label}</h4>
      {sections.length === 0 && <p className="secondary">Nessuna sezione. Aggiungi la prima qui sotto.</p>}
      {sections.map((section, index) => {
        const type = definition.sections.find((candidate) => candidate.type === section.type)
        const own = problems.filter(({ sectionId }) => sectionId === section.id)
        const isOpen = openIds.has(section.id)
        const name = type?.label ?? section.type
        return (
          <article className="card section" key={section.id} data-section={section.id} aria-label={name}>
            <header>
              <button type="button" className="section-toggle" aria-expanded={isOpen} onClick={() => toggle(section.id)}>
                {isOpen ? <ChevronDown /> : <ChevronRight />}
                <strong>{name}</strong>
                <span className="secondary">{summary(section)}</span>
              </button>
              {own.length > 0 && <span className="badge badge-problem">{countText(own.length, 'problema', 'problemi')}</span>}
              <button type="button" className="btn-icon" title="Sposta su" aria-label={`Sposta su: ${name}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp /></button>
              <button type="button" className="btn-icon" title="Sposta giù" aria-label={`Sposta giù: ${name}`} disabled={index === sections.length - 1} onClick={() => move(index, 1)}><ArrowDown /></button>
              <button
                type="button" className="btn-icon" title="Elimina" aria-label={`Elimina: ${name}`}
                onClick={() => window.confirm(`Eliminare la sezione “${name}”?`) && onChange(sections.filter(({ id }) => id !== section.id))}
              ><Trash2 /></button>
            </header>
            {isOpen && (type
              ? (
                <FieldList
                  fields={type.fields} values={section} problems={own} path=""
                  onChange={(values) => onChange(sections.map((candidate) => (candidate.id === section.id ? { ...values, id: section.id, type: section.type } : candidate)))}
                />
              )
              : <p>{problemText['unknown-section']} I dati sono conservati, ma va eliminata prima di pubblicare la pagina.</p>)}
          </article>
        )
      })}
      {isChoosing
        ? (
          <div className="add-section">
            <label>
              Tipo di sezione
              <select className="input" autoFocus value="" onChange={(event) => add(event.target.value)}>
                <option value="" disabled>Scegli il tipo...</option>
                {definition.sections.map(({ type, label: typeLabel }) => <option key={type} value={type}>{typeLabel}</option>)}
              </select>
            </label>
            <button type="button" className="btn-secondary" onClick={() => { setIsChoosing(false); focus('button.add-section') }}><X />Annulla</button>
          </div>
        )
        : <button type="button" className="btn-secondary add-section" onClick={() => setIsChoosing(true)}><Plus />Aggiungi una sezione</button>}
    </section>
  )
}

/** First words of the section, to recognize it while it is closed. */
function summary({ id: _id, type: _type, ...values }: Section): string {
  const text = Object.values(values).find((value): value is string => typeof value === 'string' && value.trim() !== '') ?? ''
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}
