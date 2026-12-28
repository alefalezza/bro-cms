export type CmsErrorCode =
  | 'unauthorized' | 'forbidden' | 'rate-limited' | 'not-found' | 'conflict' | 'unavailable' | 'not-eligible'
  | 'too-large' | 'protected-branch' | 'workflow-permission'
  | 'address-invalid' | 'address-taken' | 'address-inside-itself' | 'home-with-subpages' | 'adapter-changed' | 'title-required' | 'image-invalid' | 'content-missing'
  | 'destination-invalid' | 'credentials-required' | 'secrets-permission' | 'workflow-changed'
  | 'languages-invalid' | 'language-in-use' | 'translation-conflict' | 'menu-conflict' | 'translation-taken' | 'address-other-language'
  | 'content-conflict' | 'content-incomplete' | 'content-invalid' | 'storage' | 'preview-failed' | 'unreadable' | 'worker-failed' | 'unknown'

/** Failure with a code that survives the Worker boundary, so the UI can explain it. */
export class CmsError extends Error {
  readonly code: CmsErrorCode

  constructor(code: CmsErrorCode, message: string = code) {
    super(message)
    this.name = 'CmsError'
    this.code = code
  }
}

interface ProviderError {
  status?: number
  message?: string
  /** REST failures carry headers in `response`, GraphQL failures directly on the error. */
  response?: { headers?: Record<string, string | number | undefined> }
  headers?: Record<string, string | number | undefined>
  errors?: { type?: string }[]
}

/** Translates Octokit REST and GraphQL failures. Octokit reports network failures as status 500. */
export function toCmsError(error: unknown): CmsError {
  if (error instanceof CmsError) return error
  if (typeof error !== 'object' || error === null) return new CmsError('unknown')
  const { status, message, response, headers, errors } = error as ProviderError
  return new CmsError(errorCode(status, message ?? '', response?.headers ?? headers ?? {}, errors ?? []), message)
}

function errorCode(
  status: number | undefined,
  message: string,
  headers: Record<string, string | number | undefined>,
  errors: { type?: string }[],
): CmsErrorCode {
  const rateLimited = status === 429
    || errors.some(({ type }) => type === 'RATE_LIMITED')
    // GraphQL can report an exhausted limit with HTTP 200, so its errors have no status.
    || ((status === 403 || status === undefined) && (String(headers['x-ratelimit-remaining']) === '0'
      || headers['retry-after'] !== undefined || /rate limit/i.test(message)))
  if (rateLimited) return 'rate-limited'
  if (errors.some(({ type }) => type === 'NOT_FOUND')) return 'not-found'
  if (errors.some(({ type }) => type === 'FORBIDDEN')) return 'forbidden'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not-found'
  if (status === 409 || status === 422) return 'conflict'
  if (status !== undefined && status >= 500) return 'unavailable'
  return 'unknown'
}

const messages: Record<CmsErrorCode, string> = {
  unauthorized: 'Il token non è valido, è scaduto oppure è stato revocato.',
  forbidden: 'Il token non ha i permessi necessari per questo repository.',
  'rate-limited': 'GitHub ha ricevuto troppe richieste. Attendi qualche minuto e riprova.',
  'not-found': 'Il repository non esiste oppure il token non può accedervi.',
  conflict: 'Il repository è cambiato nel frattempo. Ricarica e riprova.',
  unavailable: 'GitHub non è raggiungibile. Controlla la connessione e riprova.',
  'not-eligible': 'Bro non può essere attivato nello stato attuale del repository. Ricarica per vedere i dettagli.',
  'too-large': 'Il repository contiene troppi file per essere analizzato.',
  'protected-branch': 'Il branch predefinito è protetto e non accetta modifiche dirette.',
  'workflow-permission': 'Il token non può scrivere i file necessari. Esci e crea un nuovo token dal link di Bro: servono i permessi Contents e Workflows su questo repository.',
  'address-invalid': 'L’indirizzo può contenere solo lettere minuscole, numeri e trattini, e “index” è riservato alla pagina iniziale.',
  'address-taken': 'Questo indirizzo è già usato da un’altra pagina del sito.',
  'address-inside-itself': 'Una pagina non può stare sotto sé stessa.',
  'home-with-subpages': 'Una pagina con sottopagine non può diventare la pagina iniziale.',
  'adapter-changed': 'Un tecnico ha modificato i file di Bro nel sito: per continuare bisogna confermare che vanno sostituiti.',
  'title-required': 'Indica il titolo della pagina.',
  'image-invalid': 'Scegli un’immagine JPG, PNG, WebP, AVIF, GIF o SVG di massimo 5 MB.',
  'destination-invalid': 'Controlla i dati del server FTP.',
  'credentials-required': 'Indica nome utente e password del server FTP.',
  'secrets-permission': 'Il token non può salvare le credenziali su GitHub: serve il permesso Secrets su questo repository.',
  'workflow-changed': 'Un tecnico ha modificato il file che pubblica il sito: per cambiare destinazione bisogna confermare che va sostituito.',
  'languages-invalid': 'Scegli la lingua predefinita e almeno un’altra lingua, senza ripetizioni.',
  'language-in-use': 'Una lingua che ha ancora pagine non si può togliere: prima elimina le sue pagine e pubblica.',
  'translation-conflict': 'Alcune pagine risultano traduzioni della stessa pagina nella stessa lingua.',
  'menu-conflict': 'Due menu della stessa lingua avrebbero lo stesso nome.',
  'translation-taken': 'Una pagina può avere una sola traduzione per lingua, e qui ce ne sarebbero due nella stessa lingua: scollegane prima una.',
  'address-other-language': 'Questo indirizzo appartiene a un’altra lingua del sito.',
  'content-missing': 'Questo contenuto non esiste più. Aggiorna da GitHub nella schermata Pubblicazione.',
  'content-conflict': 'Alcuni contenuti sono cambiati anche su GitHub. Scegli quale versione tenere, poi pubblica di nuovo.',
  'content-incomplete': 'Completa i contenuti segnalati prima di pubblicare.',
  'content-invalid': 'Un file di Bro contiene dati non validi e va corretto da un tecnico.',
  storage: 'Il browser non riesce a salvare le bozze. Controlla lo spazio disponibile e le impostazioni sulla privacy.',
  'preview-failed': 'L’anteprima non riesce a mostrare questa pagina. Le modifiche sono comunque salvate.',
  unreadable: 'GitHub non ha restituito i file del branch predefinito. Verifica che il branch esista e riprova.',
  'worker-failed': 'Bro non si è avviato correttamente. Ricarica la pagina.',
  unknown: 'Si è verificato un errore imprevisto. Riprova.',
}

export function describeError(error: unknown): string {
  if (!(error instanceof CmsError)) return messages.unknown
  // The detail names what must be corrected.
  const hasDetail = ['content-invalid', 'preview-failed', 'address-taken', 'address-invalid', 'language-in-use', 'translation-conflict', 'menu-conflict'].includes(error.code) && error.message !== error.code
  return hasDetail ? `${messages[error.code]} (${error.message})` : messages[error.code]
}
