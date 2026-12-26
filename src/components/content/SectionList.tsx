import { useState } from 'react'
import type { Section } from '../../../site/bro/astro/contract'
import { initialValues, type PageProblem } from '../../content/pageDocument'
import { useContent } from './contentContext'
import { countText, problemText } from './contentText'
import { FieldList } from './FieldList'

interface SectionListProps {
  label: string
  sections: Section[]
  problems: PageProblem[]
  onChange(sections: Section[]): void
}

export function SectionList({ label, sections, problems, onChange }: SectionListProps) {
  const { view: { definition } } = useContent()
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
  }
  const move = (index: number, offset: number) =>
    onChange(sections.filter((_section, position) => position !== index).toSpliced(index + offset, 0, sections[index]))

  return (
    <section className="area" aria-label={label}>
      <h4>{label}</h4>
      {sections.length === 0 && <p className="secondary">Nessuna sezione. Aggiungi la prima qui sotto.</p>}
      {sections.map((section, index) => {
        const type = definition.sections.find((candidate) => candidate.type === section.type)
        const own = problems.filter(({ sectionId }) => sectionId === section.id)
        const isOpen = openIds.has(section.id)
        const name = type?.label ?? section.type
        return (
          <article className="card section" key={section.id} aria-label={name}>
            <header>
              <button type="button" className="section-toggle" aria-expanded={isOpen} onClick={() => toggle(section.id)}>
                <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                <strong>{name}</strong>
                <span className="secondary">{summary(section)}</span>
              </button>
              {own.length > 0 && <span className="badge badge-problem">{countText(own.length, 'problema', 'problemi')}</span>}
              <button type="button" className="btn-icon" aria-label={`Sposta su: ${name}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button type="button" className="btn-icon" aria-label={`Sposta giù: ${name}`} disabled={index === sections.length - 1} onClick={() => move(index, 1)}>↓</button>
              <button
                type="button" className="btn-icon" aria-label={`Elimina: ${name}`}
                onClick={() => window.confirm(`Eliminare la sezione “${name}”?`) && onChange(sections.filter(({ id }) => id !== section.id))}
              >✕</button>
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
      <label className="add-section">
        Aggiungi una sezione
        <select className="input" value="" onChange={(event) => add(event.target.value)}>
          <option value="" disabled>Scegli il tipo...</option>
          {definition.sections.map(({ type, label: typeLabel }) => <option key={type} value={type}>{typeLabel}</option>)}
        </select>
      </label>
    </section>
  )
}

/** First words of the section, to recognize it while it is closed. */
function summary({ id: _id, type: _type, ...values }: Section): string {
  const text = Object.values(values).find((value): value is string => typeof value === 'string' && value.trim() !== '') ?? ''
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}
