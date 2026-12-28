import { useRef, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { addressKey, findRedirectProblems, type Redirect, type RedirectProblem } from '../../../site/bro/astro/redirects-contract'
import { redirectsPath, useContent } from './contentContext'
import { redirectProblemText } from './contentText'
import { DestinationInput, type Destination } from './DestinationInput'
import { SaveStatus } from './SaveStatus'

export function Redirects() {
  const { view } = useContent()
  if (!view.redirects) {
    return <div className="error-message" role="alert"><p>Il file dei redirect non è leggibile e va corretto da un tecnico: bro/redirects.json</p></div>
  }
  return <RedirectForm saved={view.redirects} />
}

/** Every change is saved as a draft at once. */
function RedirectForm({ saved }: { saved: Redirect[] }) {
  const { view, save, unsaved, isLocked } = useContent()
  const edit = unsaved[redirectsPath]?.action
  const redirects = edit?.type === 'save-redirects' ? edit.redirects : saved
  const pages = [...view.pages.map(({ address }) => address), ...view.developerPages]
  const findProblems = (list: Redirect[]) => findRedirectProblems(list, view.pages.map(({ slug }) => slug), { pages, files: view.siteFiles })
  const problems = findProblems(redirects)
  const pageAddresses = new Set(pages.map(addressKey))

  // An edit not saved yet keeps the version it started from, even if a newer one has been read since.
  const base = edit ? edit.base : view.redirectsSource
  const change = (next: Redirect[]) => save({ type: 'save-redirects', redirects: next, base })

  return (
    <section inert={isLocked}>
      <div className="page-heading">
        <h3>Redirect</h3><SaveStatus path={redirectsPath} />
      </div>
      <p>
        Un redirect porta chi apre un vecchio indirizzo a quello giusto. Quando cambi l’indirizzo di una pagina pubblicata, Bro lo crea da solo.
      </p>
      <NewRedirectForm
        findProblems={(redirect) => findProblems([...redirects, redirect])[redirects.length]}
        onCreate={(redirect) => change([...redirects, redirect])}
      />
      {redirects.length === 0 && <p className="secondary">Non ci sono ancora redirect.</p>}
      <ul className="site-list" aria-label="Redirect del sito">
        {redirects.map((redirect, index) => (
          <li key={index}>
            <RedirectRow
              redirect={redirect} problems={problems[index]} isInactive={pageAddresses.has(addressKey(redirect.from))}
              onChange={(next) => change(redirects.map((candidate, position) => (position === index ? next : candidate)))}
              onDelete={() => change(redirects.filter((_redirect, position) => position !== index))}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

interface RedirectRowProps {
  redirect: Redirect
  problems: RedirectProblem[]
  /** A page is shown at the old address. */
  isInactive: boolean
  onChange(redirect: Redirect): void
  onDelete(): void
}

function RedirectRow({ redirect, problems, isInactive, onChange, onDelete }: RedirectRowProps) {
  const name = redirect.from || 'redirect senza indirizzo'
  const choose = (destination: Destination) => {
    const { slug: _slug, url: _url, ...others } = redirect
    onChange({ ...others, ...destination })
  }
  return (
    <div className="menu-item redirect" role="group" aria-label={name}>
      <input
        className="input" aria-label="Vecchio indirizzo" value={redirect.from} aria-invalid={problems.some((problem) => problem.startsWith('from-'))}
        onChange={(event) => onChange({ ...redirect, from: event.target.value.trim() })}
      />
      <span aria-hidden="true">→</span>
      <DestinationInput value={redirect} isInvalid={problems.includes('destination')} onChange={choose} />
      <button type="button" className="btn-icon" title="Elimina" aria-label={`Elimina: ${name}`} onClick={onDelete}><Trash2 /></button>
      {problems.length > 0 && <span className="field-problem">{problems.map((problem) => redirectProblemText[problem]).join(' ')}</span>}
      {problems.length === 0 && isInactive && (
        <span className="secondary">Non attivo: a questo indirizzo c’è una pagina, e i visitatori vedono quella.</span>
      )}
    </div>
  )
}

/** Adds a redirect only when it is complete, so that a half-written one never blocks publishing. */
function NewRedirectForm({ findProblems, onCreate }: { findProblems(redirect: Redirect): RedirectProblem[]; onCreate(redirect: Redirect): void }) {
  const [from, setFrom] = useState('')
  const fromInput = useRef<HTMLInputElement>(null)
  const [destination, setDestination] = useState<Destination>({ url: '' })
  const [problems, setProblems] = useState<RedirectProblem[]>([])

  const create = (event: FormEvent) => {
    event.preventDefault()
    const redirect = { from, ...destination }
    const found = findProblems(redirect)
    setProblems(found)
    if (found.length > 0) return
    onCreate(redirect)
    setFrom('')
    setDestination({ url: '' })
    // The button becomes disabled and would lose the keyboard focus.
    fromInput.current?.focus()
  }

  return (
    <form className="card form" aria-label="Nuovo redirect" onSubmit={create}>
      <label>
        Vecchio indirizzo
        <input
          ref={fromInput} className="input" placeholder="/vecchia-pagina/" value={from} aria-invalid={problems.some((problem) => problem.startsWith('from-'))}
          onChange={(event) => setFrom(event.target.value.trim())}
        />
      </label>
      <div className="field">
        <span>Destinazione</span>
        <DestinationInput value={destination} isInvalid={problems.includes('destination')} onChange={setDestination} />
      </div>
      {problems.length > 0 && <span className="field-problem" role="alert">{problems.map((problem) => redirectProblemText[problem]).join(' ')}</span>}
      <div className="actions"><button type="submit" className="btn-primary" disabled={!from}><Plus />Aggiungi redirect</button></div>
    </form>
  )
}
