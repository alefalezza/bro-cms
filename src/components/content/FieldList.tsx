import { useId } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import type { FieldDefinition, JsonObject } from '../../../site/bro/astro/contract'
import { initialValues, type PageProblem } from '../../content/pageDocument'
import { useContent } from './contentContext'
import { problemText } from './contentText'
import { ImageInput } from './ImageInput'
import { MarkdownInput } from './MarkdownInput'
import { useMoveFocus } from './useMoveFocus'

interface FieldListProps {
  fields: FieldDefinition[]
  values: JsonObject
  problems: PageProblem[]
  /** Location of these fields inside the section; empty at the first level. */
  path: string
  onChange(values: JsonObject): void
}

export function FieldList({ fields, values, problems, path, onChange }: FieldListProps) {
  const change = (name: string, value: unknown) => {
    const { [name]: _previous, ...others } = values
    const isEmpty = value === '' || (Array.isArray(value) && value.length === 0)
    // An empty value is the same as a missing one: keep the file clean.
    onChange(isEmpty ? others : { ...values, [name]: value })
  }
  return (
    <div className="form">
      {fields.map((field) => (
        <Field
          key={field.name} field={field} value={values[field.name]} problems={problems} path={`${path}${field.name}`}
          onChange={(value) => change(field.name, value)}
        />
      ))}
    </div>
  )
}

interface FieldProps {
  field: FieldDefinition
  value: unknown
  problems: PageProblem[]
  path: string
  onChange(value: unknown): void
}

export interface InputProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

function Field({ field, value, problems, path, onChange }: FieldProps) {
  const id = useId()
  const problem = problems.find((candidate) => candidate.path === path)
  if (field.type === 'list') return <ListField field={field} value={value} problems={problems} path={path} onChange={onChange} />

  const input: InputProps = { id, 'aria-invalid': Boolean(problem), 'aria-describedby': problem && `${id}-problem` }
  if (field.type === 'boolean') {
    return (
      <div className="field">
        <div className="checkbox">
          <input {...input} type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />
          <label htmlFor={id}>{field.label}</label>
        </div>
        {problem && <span className="field-problem" id={`${id}-problem`}>{problemText[problem.code]}</span>}
      </div>
    )
  }
  return (
    <div className="field">
      {/* The visual editor is not a form control: the browser does not lead there from the label. */}
      <label htmlFor={id} id={`${id}-label`} onClick={() => document.getElementById(id)?.focus()}>{field.label}{field.required && <span className="secondary"> (obbligatorio)</span>}</label>
      <TextualInput field={field} value={typeof value === 'string' ? value : ''} input={input} onChange={onChange} />
      {problem && <span className="field-problem" id={`${id}-problem`}>{problemText[problem.code]}</span>}
    </div>
  )
}

interface TextualInputProps { field: FieldDefinition; value: string; input: InputProps; onChange(value: string): void }

function TextualInput({ field, value, input, onChange }: TextualInputProps) {
  switch (field.type) {
    case 'longtext':
      return <textarea {...input} className="input" rows={5} value={value} onChange={(event) => onChange(event.target.value)} />
    case 'markdown': return <MarkdownInput input={input} value={value} onChange={onChange} />
    case 'image': return <ImageInput input={input} value={value} onChange={onChange} />
    case 'link': return <AddressInput input={input} value={value} onChange={onChange} />
    case 'select':
      return (
        <select {...input} className="input" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">{field.required ? 'Scegli...' : 'Predefinito'}</option>
          {value && !field.options?.includes(value) && <option value={value} disabled>{value}</option>}
          {field.options?.map((option) => <option key={option}>{option}</option>)}
        </select>
      )
    default: return <input {...input} className="input" value={value} onChange={(event) => onChange(event.target.value)} />
  }
}

/** Free address with the pages of the site as suggestions. */
export function AddressInput({ input, value, onChange }: { input: Partial<InputProps> & { 'aria-label'?: string; autoFocus?: boolean }; value: string; onChange(value: string): void }) {
  const { view } = useContent()
  const listId = useId()
  return (
    <>
      <input
        {...input} className="input" list={listId} placeholder="/contatti/ oppure https://..." value={value}
        onChange={(event) => onChange(event.target.value.trim())}
      />
      <datalist id={listId}>
        {view.pages.map(({ address, title }) => <option key={address} value={address}>{title}</option>)}
        {view.developerPages.filter((address) => !view.pages.some((page) => page.address === address))
          .map((address) => <option key={address} value={address} />)}
      </datalist>
    </>
  )
}

function ListField({ field, value, problems, path, onChange }: FieldProps) {
  // Developers can write items that are not objects: they can only be moved or deleted.
  const items: unknown[] = Array.isArray(value) ? value : []
  const { container, follow } = useMoveFocus<HTMLFieldSetElement>()
  const problem = problems.find((candidate) => candidate.path === path)
  const move = (index: number, offset: number) => {
    follow(String(index + offset), offset < 0 ? 'up' : 'down')
    onChange(items.filter((_item, position) => position !== index).toSpliced(index + offset, 0, items[index]))
  }

  return (
    <fieldset className="list-field" ref={container}>
      <legend>{field.label}{field.required && <span className="secondary"> (obbligatorio)</span>}</legend>
      {items.map((item, index) => (
        <div className="list-item" role="group" aria-label={`${field.label} ${index + 1}`} key={index} data-item={index}>
          <div className="list-item-actions">
            <span className="secondary">{index + 1}</span>
            <button type="button" className="btn-icon" data-operation="up" title="Sposta su" aria-label={`Sposta su: ${field.label} ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp /></button>
            <button type="button" className="btn-icon" data-operation="down" title="Sposta giù" aria-label={`Sposta giù: ${field.label} ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, 1)}><ArrowDown /></button>
            <button type="button" className="btn-icon" title="Elimina" aria-label={`Elimina: ${field.label} ${index + 1}`} onClick={() => onChange(items.filter((_item, position) => position !== index))}><Trash2 /></button>
          </div>
          {isObject(item)
            ? (
              <FieldList
                fields={field.fields ?? []} values={item} problems={problems} path={`${path}[${index}].`}
                onChange={(values) => onChange(items.map((candidate, position) => (position === index ? values : candidate)))}
              />
            )
            : <span className="field-problem">{problemText['invalid-value']} Elimina questa voce.</span>}
        </div>
      ))}
      {problem && <span className="field-problem">{problemText[problem.code]}</span>}
      <button type="button" className="btn-secondary" onClick={() => onChange([...items, initialValues(field.fields ?? [])])}><Plus />Aggiungi a {field.label}</button>
    </fieldset>
  )
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
