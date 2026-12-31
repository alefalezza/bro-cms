import { FunctionError } from 'bro-ai-assistant'
import { findFieldProblems, type FieldDefinition, type FieldProblemCode, type JsonObject } from '../../site/bro/astro/contract'
import { initialValues } from '../content/pageDocument'
import { findTextProblem, hasHtml } from './textChecks'

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value)
const isEmpty = (value: unknown) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0)
const itemsOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
/** The order of the properties has no meaning. */
const sortProperties = (_name: string, value: unknown) => (isObject(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value)
export const isSame = (a: unknown, b: unknown) => JSON.stringify(a ?? null, sortProperties) === JSON.stringify(b ?? null, sortProperties)

const problemReasons: Record<Exclude<FieldProblemCode, 'required'>, string> = {
  'invalid-value': 'has the wrong type',
  'invalid-option': 'is not one of the options',
  'invalid-link': 'is not a valid link: use an address of the site such as /contatti/, or a complete one that starts with https://',
  'invalid-image': 'is not a valid image',
}

interface CheckOptions { siteImages: readonly string[]; path?: string }

/**
 * Refuses what the assistant must not write, with a reason for the model. A missing required value is accepted, as
 * in the editor. `previous` are the values that the new ones replace: more than one inside a list, whose items can
 * change place.
 */
export function refuseUnsafeValues(fields: FieldDefinition[], values: JsonObject, previous: JsonObject[], { siteImages, path = '' }: CheckOptions): void {
  for (const [name, value] of Object.entries(values)) {
    const at = `${path}${name}`
    const field = fields.find((candidate) => candidate.name === name)
    if (!field) throw new FunctionError(`There is no field "${at}". The fields are: ${fields.map((candidate) => candidate.name).join(', ')}.`)
    const old = previous.map((item) => item[name]).filter((item) => !isEmpty(item))
    if (field.type === 'list') {
      if (old.some((item) => !Array.isArray(item))) throw new FunctionError(`"${at}" does not contain a list, although it should: only a developer can correct it.`)
      refuseUnsafeList(field, value, old.flatMap(itemsOf), { siteImages, path: at })
      continue
    }
    if (old.some((item) => isSame(item, value))) continue
    // In a list the item with HTML can have changed place: refuseUnsafeList checks that it is still there.
    if (field.type === 'markdown' && !path && old.some((text) => typeof text === 'string' && hasHtml(text))) {
      throw new FunctionError(`The text "${at}" contains HTML: only the person can change it, in the editor.`)
    }
    if (isEmpty(value)) continue
    for (const { code } of findFieldProblems({ [name]: value }, [field])) {
      if (code !== 'required') throw new FunctionError(`The value of "${at}" ${problemReasons[code]}.`)
    }
    if (field.type === 'image' && !siteImages.includes(value as string)) throw new FunctionError(`The image of "${at}" is not in the site: use only those of read_images.`)
    if (field.type === 'markdown') {
      const problem = findTextProblem(value as string, old.filter((text) => typeof text === 'string'), siteImages)
      if (problem) throw new FunctionError(`The value of "${at}" cannot be used. ${problem}`)
    }
  }
}

function refuseUnsafeList(field: FieldDefinition, value: unknown, oldItems: unknown[], { siteImages, path }: { siteImages: readonly string[]; path: string }): void {
  const fields = field.fields ?? []
  if (!isEmpty(value) && (!Array.isArray(value) || !value.every(isObject))) throw new FunctionError(`The value of "${path}" must be a list of objects.`)
  // Nothing says which new item corresponds to an old one, so what Bro does not know would be lost.
  if (oldItems.some((item) => !isObject(item) || Object.keys(item).some((name) => !fields.some((known) => known.name === name)))) {
    throw new FunctionError(`The list "${path}" contains data that Bro does not know: only the person can change it, in the editor.`)
  }
  const items = itemsOf(value) as JsonObject[]
  const previous = oldItems as JsonObject[]
  for (const { name } of fields.filter(({ type }) => type === 'markdown')) {
    const kept = previous.map((item) => item[name]).filter((text): text is string => typeof text === 'string' && hasHtml(text))
    if (kept.some((text) => !items.some((item) => item[name] === text))) {
      throw new FunctionError(`A text in the list "${path}" contains HTML: only the person can change or remove it, in the editor.`)
    }
  }
  items.forEach((item, index) => refuseUnsafeValues(fields, item, previous, { siteImages, path: `${path}[${index}].` }))
}

/** An empty value is the same as a missing one, as in the editor. Unknown properties are kept. */
export function mergeValues(current: JsonObject, values: JsonObject, fields: FieldDefinition[]): JsonObject {
  const next = { ...current }
  for (const [name, value] of Object.entries(values)) {
    const field = fields.find((candidate) => candidate.name === name)
    if (isEmpty(value)) delete next[name]
    else next[name] = field?.type === 'list' ? (value as JsonObject[]).map((item) => mergeValues(initialValues(field.fields ?? []), item, field.fields ?? [])) : value
  }
  return next
}

/** A value in words, for the person who confirms it. */
export function describeValue(field: FieldDefinition, value: unknown): string {
  if (isEmpty(value)) return ''
  if (typeof value === 'boolean') return value ? 'Sì' : 'No'
  if (field.type !== 'list') return typeof value === 'string' ? value : JSON.stringify(value)
  return itemsOf(value).map((item, index) => {
    const lines = (field.fields ?? []).flatMap((inner) => {
      const text = isObject(item) ? describeValue(inner, item[inner.name]) : ''
      return text ? [`${inner.label}: ${text}`] : []
    })
    return [`${field.label} ${index + 1}`, ...lines].join('\n')
  }).join('\n\n')
}

/** Labels of the required fields without a value, also inside lists. */
export function findMissingLabels(fields: FieldDefinition[], values: JsonObject): string[] {
  return fields.flatMap((field) => {
    const value = values[field.name]
    if (isEmpty(value)) return field.required ? [field.label] : []
    if (field.type !== 'list') return findFieldProblems(values, [field]).some(({ code }) => code === 'required') ? [field.label] : []
    return itemsOf(value).flatMap((item, index) => (isObject(item) ? findMissingLabels(field.fields ?? [], item).map((label) => `${field.label} ${index + 1}: ${label}`) : []))
  })
}
