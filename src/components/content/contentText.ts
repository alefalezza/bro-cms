import type { ContentChange } from '../../content/contentView'
import type { RedirectProblem } from '../../../site/bro/astro/redirects-contract'
import type { PageProblem } from '../../content/pageDocument'

export const problemText: Record<PageProblem['code'], string> = {
  required: 'Campo obbligatorio.',
  'invalid-value': 'Il valore non è valido.',
  'invalid-option': 'Scegli uno dei valori disponibili.',
  'invalid-link': 'Indica un indirizzo del sito, come /contatti/, oppure un indirizzo completo che inizia con https://.',
  'invalid-image': 'Indica un’immagine del sito oppure un indirizzo completo.',
  'unknown-section': 'Questo sito non prevede più questo tipo di sezione.',
  'unknown-area': 'La pagina contiene sezioni in un’area che il layout non prevede più.',
  'invalid-address': 'L’indirizzo non è valido e impedisce di pubblicare il sito. Cambialo in fondo alla pagina.',
  'unknown-layout': 'Il layout della pagina non esiste più. Scegline un altro.',
}

export const redirectProblemText: Record<RedirectProblem, string> = {
  'from-invalid': 'Il vecchio indirizzo deve iniziare con / e contenere solo lettere senza accenti, numeri, punti, trattini e /. Scrivi solo la parte che segue l’indirizzo del sito, senza index.html finale: se il sito sta in una cartella, come utente.github.io/sito/, non ripeterla.',
  'from-duplicated': 'C’è già un redirect da questo indirizzo.',
  'from-is-file': 'A questo indirizzo c’è già un file del sito, che i visitatori ricevono.',
  destination: 'Scegli una pagina oppure indica un indirizzo valido, come /contatti/ o https://...',
  loop: 'Questo redirect riporta al punto di partenza.',
}

export const changeKindText: Record<ContentChange['kind'], string> = {
  added: 'Nuovo', modified: 'Modificato', deleted: 'Eliminato', moved: 'Indirizzo cambiato',
}

const italianNames = new Intl.DisplayNames(['it'], { type: 'language' })

/** Italian name of a language, for the middle of a sentence; its code when the browser does not know it. */
export function languageText(code: string): string {
  try {
    return italianNames.of(code) ?? code
  } catch {
    return code
  }
}

/** The same name, for headings and buttons. */
export function languageLabel(code: string): string {
  const name = languageText(code)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function countText(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}
