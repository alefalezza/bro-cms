import { useContent } from './contentContext'
import { AddressInput } from './FieldList'

/** Exactly one property is present: a Bro Page or any other address. */
export type Destination = { slug: string; url?: undefined } | { url: string; slug?: undefined }

interface DestinationInputProps {
  value: { slug?: string; url?: string }
  isInvalid: boolean
  onChange(destination: Destination): void
}

/** Chooses where a menu item or a redirect leads. */
export function DestinationInput({ value: { slug: chosen, url = '' }, isInvalid, onChange }: DestinationInputProps) {
  const { view } = useContent()
  return (
    <>
      <select
        aria-invalid={isInvalid && chosen !== undefined} className="input" aria-label="Destinazione" value={chosen ?? ''}
        onChange={({ target }) => onChange(target.value ? { slug: target.value } : { url: '' })}
      >
        <option value="">Altro indirizzo</option>
        {chosen !== undefined && !view.pages.some(({ slug }) => slug === chosen) && <option value={chosen}>Pagina mancante: {chosen}</option>}
        {/* Pages of several languages can have the same title. */}
        {view.pages.map(({ slug, title, address, language }) => <option key={slug} value={slug}>{title || slug}{(slug.includes('/') || language) && ` (${address})`}</option>)}
      </select>
      {chosen === undefined && (
        <AddressInput input={{ 'aria-label': 'Indirizzo', 'aria-invalid': isInvalid }} value={url} onChange={(next) => onChange({ url: next })} />
      )}
    </>
  )
}
