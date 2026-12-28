import { languageOf } from '../../../site/bro/astro/languages'
import { isValidSlug, pageAddress } from '../../content/pageDocument'
import { buildPageTree, flattenTree, isBelow } from '../../content/pageTree'
import { firstLevel } from './useSiteLanguage'
import { useContent } from './contentContext'

interface AddressFieldsProps {
  /** Slug of the Page or segment above, or the first level of the language. */
  parent: string
  /** Only Pages of this language can be above; undefined when the Site has one. */
  language?: string
  /** Last part of the address. */
  name: string
  /** Page being moved: it cannot be placed below itself. */
  moving?: string
  onParentChange(parent: string): void
  onNameChange(name: string): void
}

/** The two parts of a Page address: where the Page is and its own segment. */
export function AddressFields({ parent, language, name, moving, onParentChange, onNameChange }: AddressFieldsProps) {
  const { view } = useContent()
  const languages = view.languages === 'invalid' ? null : view.languages
  const root = firstLevel(language, languages)
  const homeAddress = pageAddress('index', view.pagesPrefix)
  const titles = new Map(view.developerPages.filter((address) => address !== homeAddress && address.startsWith(homeAddress))
    .map((address) => [address.slice(homeAddress.length, -1), 'Pagina del sito']))
  for (const { slug, page } of flattenTree(buildPageTree(view.pages))) titles.set(slug, page?.title || slug)
  titles.delete(root)
  if (parent !== root && !titles.has(parent)) titles.set(parent, parent)
  const parents = [...titles].filter(([slug]) => slug === parent
    || (isValidSlug(slug) && slug !== 'index' && languageOf(slug, languages) === language && (moving === undefined || (slug !== moving && !isBelow(slug, moving)))))
  parents.sort(([first], [second]) => first.localeCompare(second))

  return (
    <>
      <label>
        Sotto
        <select className="input" value={parent} onChange={(event) => onParentChange(event.target.value)}>
          <option value={root}>Nessuna pagina: primo livello</option>
          {parents.map(([slug, title]) => <option key={slug} value={slug}>{title} ({pageAddress(slug, view.pagesPrefix)})</option>)}
        </select>
      </label>
      <label>
        Indirizzo
        <input className="input" value={name} onChange={(event) => onNameChange(event.target.value)} />
      </label>
    </>
  )
}
