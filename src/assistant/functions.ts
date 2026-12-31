/* Everything that the model can read and propose. What is not here, it cannot do. */
import { defineChange, defineRead, FunctionError, OutdatedError, type AppFunction } from 'bro-ai-assistant'
import { z } from 'zod'
import type { FieldDefinition, JsonObject, MenuItem, PageDocument, Section, SectionDefinition } from '../../site/bro/astro/contract'
import { languageOf } from '../../site/bro/astro/languages'
import { describeError } from '../cmsError'
import { languageText } from '../components/content/contentText'
import { initialValues, isValidSlug, pageAddress } from '../content/pageDocument'
import type { AssistantSite } from './assistantSite'
import { describeValue, findMissingLabels, isSame, mergeValues, refuseUnsafeValues } from './fieldValues'

/** The library cuts longer results at 40,000 characters. */
const MAX_RESULT_CHARACTERS = 36_000
const MAX_IMAGES = 200

const slugInput = z.string().describe('Slug of the page, as in the data')
const valuesInput = z.record(z.string(), z.unknown()).describe('Values by field name. The value of a list is an array of objects with the fields of its items')

const describeFields = (fields: FieldDefinition[]): unknown[] => fields.map(({ name, label, type, required, options, fields: inner }) => ({
  name, label, type, ...(required && { required }), ...(options && { options }), ...(inner && { fields: describeFields(inner) }),
}))
const describeType = ({ type, label, fields }: SectionDefinition) => ({ type, label, fields: describeFields(fields) })

export function createFunctions(site: AssistantSite): AppFunction[] {
  const titleOf = (slug: string) => site.readDocument(slug)?.title || site.read().pages.find((page) => page.slug === slug)?.title || slug

  /** With the address, because two pages can have the same title. */
  const describePageName = (slug: string) => `«${titleOf(slug)}» (${pageAddress(slug, site.read().pagesPrefix)})`

  const requireDocument = (slug: string): PageDocument => {
    const page = site.read().pages.find((candidate) => candidate.slug === slug)
    if (!page) throw new FunctionError(`There is no page with the slug "${slug}".`)
    const document = site.readDocument(slug)
    if (!document) throw new FunctionError(`The file of this page cannot be read, and a developer has to correct it: ${page.error}`)
    return document
  }
  const findSection = (document: PageDocument, id: string) => Object.values(document.areas).flat().find((section) => section.id === id)
  const requireSection = (slug: string, id: string) => {
    const document = requireDocument(slug)
    const section = findSection(document, id)
    if (!section) throw new FunctionError(`There is no section with the id "${id}" in this page.`)
    const type = site.read().definition.sections.find((candidate) => candidate.type === section.type)
    if (!type) throw new FunctionError('The site no longer has this type of section: it can only be deleted, by the person.')
    // The model would read only a part of it, and could then delete the rest.
    if (JSON.stringify(section).length > MAX_RESULT_CHARACTERS) throw new FunctionError('This section is too long for the assistant: only the person can change it, in the editor.')
    return { document, section, type }
  }
  const requireFree = () => {
    if (site.isLocked()) throw new FunctionError('Bro is busy with another action, such as a publication. Nothing was changed: it can be proposed again when it ends.')
  }
  /** The document as it is now, for a change that was prepared earlier. */
  const readCurrent = (slug: string): PageDocument => {
    requireFree()
    const document = site.readDocument(slug)
    if (!document) throw new OutdatedError('The page no longer exists.')
    return document
  }
  const save = async (slug: string, document: PageDocument) => {
    if (!await site.saveDocument(slug, document)) throw new FunctionError('The change is in the editor, but this browser could not save it: the person sees an error with a button to try again.')
  }

  return [
    defineRead({
      name: 'read_page',
      description: 'Reads the content of a page, also not published yet: areas, sections with their id, values, and the fields of each type of section.',
      input: z.strictObject({ slug: slugInput, section: z.string().optional().describe('Id of a section, to read only that one') }),
      title: ({ slug }) => `Pagina «${titleOf(slug)}»`,
      run: ({ slug, section: id }) => {
        const document = requireDocument(slug)
        if (id !== undefined) {
          const { section, type } = requireSection(slug, id)
          return { section, fields: describeFields(type.fields) }
        }
        const { definition } = site.read()
        const layout = definition.layouts.find(({ name }) => name === document.layout)
        const used = new Set(Object.values(document.areas).flat().map(({ type }) => type))
        const describePage = (describeSection: (section: Section) => unknown) => ({
          title: document.title, layout: document.layout,
          areas: Object.entries(document.areas).map(([name, sections]) => ({ name, label: layout?.areas.find((area) => area.name === name)?.label, sections: sections.map(describeSection) })),
          sectionTypes: definition.sections.filter(({ type }) => used.has(type)).map(describeType),
        })
        const complete = describePage((section) => section)
        if (JSON.stringify(complete).length <= MAX_RESULT_CHARACTERS) return complete
        return {
          note: 'This page is too long to be read at once. Here is only the beginning of each section: read them one at a time before changing them.',
          ...describePage(({ id: sectionId, type, ...values }) => ({ id: sectionId, type, beginning: JSON.stringify(values).slice(0, 100) })),
        }
      },
    }),
    defineRead({
      name: 'read_section_types',
      description: 'Reads the layouts of the site with their areas, and the types of section with their fields. Use it before adding a section.',
      input: z.strictObject({}),
      title: () => 'Tipi di sezione',
      run: () => {
        const { layouts, sections } = site.read().definition
        return { layouts: layouts.map(({ name, label, areas }) => ({ name, label, areas: areas.map((area) => ({ name: area.name, label: area.label })) })), sections: sections.map(describeType) }
      },
    }),
    defineRead({
      name: 'read_menus',
      description: 'Reads the menus of the site and where their items lead.',
      input: z.strictObject({}),
      title: () => 'Menu',
      run: () => {
        const { menus } = site.read()
        if (!menus) throw new FunctionError('The file of the menus cannot be read, and a developer has to correct it.')
        const describeItem = ({ label, slug, url, children }: MenuItem): unknown => ({ label, ...(slug !== undefined ? { page: slug } : { url }), ...(children.length > 0 && { children: children.map(describeItem) }) })
        return menus.map(({ name, language, pageTree }) => ({ name, ...(language && { language }), items: pageTree.map(describeItem) }))
      },
    }),
    defineRead({
      name: 'read_images',
      description: `Lists the addresses of the images of the site, at most ${MAX_IMAGES}. It does not show the images.`,
      input: z.strictObject({ search: z.string().optional().describe('Part of the address') }),
      title: () => 'Nomi delle immagini',
      run: ({ search = '' }) => {
        const found = site.read().images.filter((address) => address.toLowerCase().includes(search.toLowerCase()))
        return { total: found.length, images: found.slice(0, MAX_IMAGES) }
      },
    }),

    defineChange({
      name: 'edit_page_title',
      description: 'Changes the title of a page. Its address does not change.',
      input: z.strictObject({ slug: slugInput, title: z.string().trim().min(1) }),
      prepare: ({ slug, title }) => {
        const shown = requireDocument(slug)
        if (shown.title === title) throw new FunctionError('The page already has this title.')
        return {
          title: `Cambia il titolo della pagina ${describePageName(slug)}`,
          values: [{ label: 'Titolo della pagina', before: shown.title, after: title }],
          apply: () => {
            const now = readCurrent(slug)
            if (now.title !== shown.title) throw new OutdatedError('The title has changed.')
            return save(slug, { ...now, title })
          },
        }
      },
    }),
    defineChange({
      name: 'edit_section',
      description: 'Changes fields of a section. Read the page first. Give only the fields to change, each with its whole new value; an empty text removes the value.',
      input: z.strictObject({ slug: slugInput, section: z.string().describe('Id of the section'), values: valuesInput }),
      prepare: ({ slug, section: id, values }) => {
        const { section: shown, type } = requireSection(slug, id)
        refuseUnsafeValues(type.fields, values, [shown], { siteImages: site.read().images })
        const next = mergeValues(shown, values, type.fields)
        const changed = type.fields.filter(({ name }) => !isSame(shown[name], next[name]))
        if (changed.length === 0) throw new FunctionError('The section already has these values.')
        return {
          title: `Modifica la sezione «${type.label}» della pagina ${describePageName(slug)}`,
          values: changed.map((field) => ({ label: field.label, before: describeValue(field, shown[field.name]), after: describeValue(field, next[field.name]) })),
          apply: () => {
            const now = readCurrent(slug)
            const section = findSection(now, id)
            // Only what was shown must be the same: other edits of the page are kept.
            if (section?.type !== shown.type || changed.some(({ name }) => !isSame(section[name], shown[name]))) throw new OutdatedError('The section has changed.')
            // Neither shown nor changed: a field that the model repeats as it was could undo an edit of the User.
            const edited = { ...mergeValues(section, Object.fromEntries(changed.map(({ name }) => [name, values[name]])), type.fields), id, type: section.type }
            return save(slug, { ...now, areas: mapAreas(now, (sections) => sections.map((candidate) => (candidate.id === id ? edited : candidate))) })
          },
        }
      },
    }),
    defineChange({
      name: 'add_section',
      description: 'Adds a section to a page. Read the types of section first. Leave out the values you do not know, such as an image that is missing: the person will complete them.',
      input: z.strictObject({
        slug: slugInput, area: z.string().describe('Name of the area'), type: z.string().describe('Type of the section'), values: valuesInput,
        after: z.string().optional().describe('Id of the section that comes before. Without it, the new one goes to the end of the area'),
      }),
      prepare: ({ slug, area, type: typeName, values, after }) => {
        const { definition, images } = site.read()
        const document = requireDocument(slug)
        const type = definition.sections.find((candidate) => candidate.type === typeName)
        if (!type) throw new FunctionError(`There is no type of section "${typeName}". The types are: ${definition.sections.map((candidate) => candidate.type).join(', ')}.`)
        const areas = definition.layouts.find(({ name }) => name === document.layout)?.areas ?? []
        const areaLabel = areas.find(({ name }) => name === area)?.label
        if (areaLabel === undefined) throw new FunctionError(`This page has no area "${area}". The areas are: ${areas.map(({ name }) => name).join(', ')}.`)
        if (after !== undefined && !document.areas[area]?.some(({ id }) => id === after)) throw new FunctionError(`There is no section with the id "${after}" in this area.`)
        refuseUnsafeValues(type.fields, values, [], { siteImages: images })
        const content: JsonObject = mergeValues(initialValues(type.fields), values, type.fields)
        const missing = findMissingLabels(type.fields, content)
        const filled = type.fields.filter(({ name }) => content[name] !== undefined)
        return {
          title: `Aggiungi una sezione «${type.label}» alla pagina ${describePageName(slug)}, in «${areaLabel}»`,
          values: [
            ...filled.map((field) => ({ label: field.label, after: describeValue(field, content[field.name]) })),
            ...(missing.length > 0 ? [{ label: 'Da completare prima di pubblicare', after: missing.join(', ') }] : []),
          ],
          apply: () => {
            const now = readCurrent(slug)
            const sections = now.areas[area] ?? []
            const position = after === undefined ? sections.length : sections.findIndex(({ id }) => id === after) + 1
            if (now.layout !== document.layout || (after !== undefined && position === 0)) throw new OutdatedError('The page has changed.')
            const section: Section = { ...content, id: crypto.randomUUID().slice(0, 8), type: type.type }
            return save(slug, { ...now, areas: { ...now.areas, [area]: sections.toSpliced(position, 0, section) } })
          },
        }
      },
    }),
    defineChange({
      name: 'create_page',
      description: 'Creates an empty page. Add its sections afterwards, with other calls.',
      input: z.strictObject({
        title: z.string().trim().min(1),
        slug: z.string().describe('Lowercase letters without accents, digits, and hyphens; "/" separates the levels, as in servizi/consulenza. A page in a language other than the default starts with its code, as in en/services'),
      }),
      prepare: ({ title, slug }) => {
        const { pages, developerPages, pagesPrefix, languages } = site.read()
        const address = pageAddress(slug, pagesPrefix)
        if (!isValidSlug(slug)) throw new FunctionError(`"${slug}" is not a valid slug.`)
        if (pages.some((page) => page.slug === slug) || developerPages.includes(address)) throw new FunctionError(`The address ${address} is already in use.`)
        const language = languageOf(slug, languages === 'invalid' ? null : languages)
        return {
          title: `Crea la pagina «${title}»`,
          values: [{ label: 'Titolo', after: title }, { label: 'Indirizzo', after: address }, ...(language ? [{ label: 'Lingua', after: languageText(language) }] : [])],
          apply: async () => {
            requireFree()
            try {
              await site.createPage({ title, slug, language })
            } catch (error) {
              throw new FunctionError(`The page was not created. ${describeError(error)}`)
            }
          },
        }
      },
    }),
  ]
}

const mapAreas = ({ areas }: PageDocument, change: (sections: Section[]) => Section[]) =>
  Object.fromEntries(Object.entries(areas).map(([name, sections]) => [name, change(sections)]))
