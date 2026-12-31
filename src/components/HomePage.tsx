import {
  ArrowLeft, ArrowRight, Bot, CodeXml, EyeOff, FilePenLine, FolderGit2, HeartHandshake, History, Image, Languages, LayoutGrid, ListTree, LogIn, MonitorDown,
  MonitorSmartphone, PiggyBank, Rocket, Save, SearchCheck, Server, ShieldCheck, Sparkles,
} from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom'
import symbol from '../assets/favicon.svg'
import { guideUrl, repositoryUrl } from '../links'
import { ConnectDialog } from './ConnectDialog'
import { LoginForm } from './LoginForm'

interface HomePageProps {
  isConnected: boolean
  onLogin: (token: string, signal: AbortSignal) => Promise<void>
  sessionExpired: boolean
}

const astro = <a href="https://astro.build/" target="_blank" rel="noreferrer">Astro</a>

// Every claim must describe what Bro does: see `openspec/specs/product-presentation`.
const reasons = [
  { Icon: Sparkles, title: 'Semplice', text: 'Scrivi, guardi l’anteprima, premi Pubblica. Bro si usa dal browser: non c’è niente da installare.' },
  { Icon: PiggyBank, title: 'Gratis, davvero', text: 'Bro non costa nulla e non ha versioni a pagamento. Anche GitHub Pages è gratis, con un repository pubblico.' },
  { Icon: ShieldCheck, title: 'Sicuro', text: 'Il sito è fatto di file statici: nessun database e nessun pannello di amministrazione da attaccare. Bro accede solo ai repository che scegli tu.' },
  { Icon: EyeOff, title: 'Privato', text: 'Bro non ha un server: il tuo browser parla direttamente con GitHub e il token resta lì. Niente cookie, niente statistiche. Solo se accendi l’assistente, ciò che legge va al fornitore che scegli tu.' },
  {
    Icon: HeartHandshake, title: 'Open source',
    text: <>Il codice è pubblico, con <a href={`${repositoryUrl}/blob/master/LICENSE`} target="_blank" rel="noreferrer">licenza MIT</a>. I contenuti sono file nel tuo repository: se un giorno ci lasciamo, resta tutto a te.</>,
  },
]

const steps = [
  { title: 'Connetti', text: <>Bro ti connette al tuo account Github, devi solo scegliere i repository da gestire, attivare GitHub Pages nelle impostazioni e sei pronto a pubblicare.</> },
  { title: 'Modifica', text: <>Parti da un progetto nuovo o da un sito {astro} esistente. Appena connesso puoi iniziare a scrivere con Bro.<br />Se sai un po’ di HTML, puoi anche personalizzare il template.</> },
  { title: 'Pubblica', text: <>Un clic: Bro costruisce il sito, controlla tutto e lo mette online. Punto.</> },
]

const features = [
  { Icon: FilePenLine, title: 'Pagine flessibili', text: 'Componi ogni pagina con le sezioni del tuo sito: le aggiungi, le sposti, le togli. Anche con sottopagine.' },
  { Icon: MonitorSmartphone, title: 'Anteprima in tempo reale', text: 'Vedi la pagina in real time, su computer e telefono.' },
  { Icon: ListTree, title: 'Gestione dei menu', text: 'Crei menu a più livelli e riordini le voci trascinandole.' },
  { Icon: Image, title: 'Immagini', text: 'Le carichi dal computer o scegli tra quelle già nel sito. Fino a 5 MB l’una.' },
  { Icon: Languages, title: 'Multilingua', text: 'Pagine e menu per ogni lingua, con le traduzioni collegate tra loro.' },
  { Icon: FolderGit2, title: 'Multisito', text: 'Un sito per repository: li gestisci tutti da un unico elenco.' },
  { Icon: SearchCheck, title: 'SEO e GEO', text: 'Pagine HTML statiche, leggibili da motori di ricerca e AI. Se sposti una pagina pubblicata, il redirect si crea da solo.' },
  { Icon: Save, title: 'Bozze al sicuro', text: 'Ogni modifica si salva nel browser mentre lavori. Se qualcuno ha cambiato la stessa pagina su GitHub, Bro ti avvisa prima di pubblicare.' },
  { Icon: Rocket, title: 'Pubblicazione automatica', text: 'Premi Pubblica e GitHub costruisce il sito e lo mette online. Bro ti dice com’è andata.' },
  { Icon: Server, title: 'GitHub Pages o FTP', text: 'Pubblichi su GitHub Pages o sul tuo hosting, via FTP o FTPS.' },
  { Icon: History, title: 'Storia completa', text: 'Ogni pubblicazione è un commit: su GitHub vedi che cosa è cambiato e quando.' },
  { Icon: ShieldCheck, title: 'Sicurezza di un sito statico', text: 'Online ci sono solo file: nessun database e nessun CMS da aggiornare sul server.' },
  { Icon: EyeOff, title: 'Privacy completa', text: 'Nessun server di Bro, nessun cookie, nessuna statistica. Token e bozze restano nel tuo browser; se accendi l’assistente, i testi che legge vanno al fornitore che hai scelto.' },
  { Icon: MonitorDown, title: 'Installabile come app', text: 'Se il tuo browser lo permette, installi Bro come una normale applicazione (PWA). La guida si legge anche offline.' },
  { Icon: Bot, title: 'Assistente facoltativo', text: 'Ti aiuta con i testi e con Bro, e cambia una bozza solo se confermi. Serve un account presso un fornitore di AI, che può avere un costo, o un programma sul tuo computer.' },
  {
    Icon: CodeXml, title: 'Codice aperto',
    text: <>La licenza è open source: puoi modificare il codice o <a href={repositoryUrl} target="_blank" rel="noreferrer">contribuire allo sviluppo su GitHub</a>.</>,
  },
]

const audiences = [
  {
    title: 'Se gestisci i contenuti',
    items: [
      'Organizza le pagine in sezioni, con testi formattati e immagini',
      'Anteprima con lo stile del tuo sito',
      'Menu drag\'n drop, anche a più livelli',
      'Multilingua: pagine collegate alle loro traduzioni e menu per ogni lingua',
      'Se cambi un indirizzo, quello vecchio continua a funzionare grazie ai redirect automatici',
    ],
  },
  {
    title: 'Se sviluppi il sito',
    items: [
      <>Il progetto {astro} resta tuo, in un normale repository, e lo puoi modificare in ogni momento</>,
      'Opt-in, opt-out: Bro aggiunge i suoi file e non sostituisce i tuoi',
      'Decidi tu quali sezioni offrire e come appaiono',
      'Pubblichi su GitHub Pages o sul tuo hosting, via FTP',
      'Ogni pubblicazione è un commit nella storia del repository',
      'Sicuro come solo un sito statico può essere: niente database, niente pannello di amministrazione da attaccare'
    ],
  },
]

/** Presents Bro. Without a session it is also where the User connects GitHub. */
export function HomePage({ isConnected, onLogin, sessionExpired }: HomePageProps) {
  /** `expired` also shows why GitHub has to be connected again. */
  const [dialog, setDialog] = useState<'closed' | 'open' | 'expired'>(!isConnected && sessionExpired ? 'expired' : 'closed')
  const { key, pathname } = useLocation()
  /** The address can change while GitHub checks the token. */
  const currentPath = useRef(pathname)
  const navigate = useNavigate()

  // Links and buttons at the end of a page would leave the next one scrolled down, or seem to do nothing on this one.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    return () => window.scrollTo(0, 0)
  }, [key])
  useLayoutEffect(() => { currentPath.current = pathname }, [pathname])

  const handleLogin = async (token: string, signal: AbortSignal) => {
    await onLogin(token, signal)
    // Any other address already leads to the screen that was asked for.
    if (matchPath('/about', currentPath.current) && !signal.aborted) navigate('/')
  }

  const mainAction = isConnected
    ? <Link to="/" className="btn-primary"><LayoutGrid />Vai ai tuoi siti</Link>
    : <button type="button" className="btn-primary" onClick={() => setDialog('open')}><LogIn />Connetti GitHub</button>

  return (
    <main className="home">
      <div className="home-top">
        <div className="home-width">
          <div>
            <h1>Il CMS, <em>senza il peso di un CMS</em></h1>
            <p className="home-lead">Bro è un CMS gratuito e open source per siti statici, che funziona interamente nel tuo bro...wser: clicca e usalo! <br /> Puoi modificare <strong>pagine</strong> e <strong>menu</strong>, gestire i <strong>redirect</strong> e i contenuti <strong>multilingua</strong>: GitHub li mette online automaticamente. Niente server, niente database, niente abbonamenti.</p>
            <div className="actions">
              {mainAction}
              <a href={guideUrl} target="_blank" rel="noreferrer">Leggi la guida</a>
            </div>
            <p className="secondary">Ti serve solo un account GitHub. I siti sono costruiti con {astro}.</p>
          </div>
          <Illustration />
        </div>
      </div>

      <Reasons />

      <section className="home-width home-split">
        <h2>Tre passi e sei online</h2>
        <ol className="home-steps">
          {steps.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
      </section>

      <section className="home-width">
        <h2>Che cosa sa fare</h2>
        <ul className="home-features">
          {features.map(({ Icon, title, text }) => <li key={title}><Icon /><h3>{title}</h3><p>{text}</p></li>)}
        </ul>
      </section>

      <section className="home-dark">
        <div className="home-width">
          <h2>Va d’accordo con tutti</h2>
          <div className="home-audiences">
            {audiences.map(({ title, items }) => (
              <div key={title}><h3>{title}</h3><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-width home-split">
        <h2>La tua privacy ci sta a cuore</h2>
        <div className="home-privacy">
          <p>Così tanto che <strong>Bro non usa cookie</strong>. Hai capito bene: non ti tracciamo in nessun modo. Niente statistiche, niente pubblicità, nessun dato personale raccolto sul tuo conto.</p>
          <p>Questo non vuol dire che non ci interessi sapere chi sei e che cosa pensi di Bro. Lo usi? Vorresti una nuova funzione? Hai scoperto un bug? <a href={`${repositoryUrl}/issues`} target="_blank" rel="noreferrer">Scrivici su GitHub</a>. Lì i messaggi sono pubblici: decidi tu che cosa raccontarci.</p>
          <p><strong>Ci vediamo, bro!</strong></p>
        </div>
      </section>

      <section className="home-end">
        <h2>Sei pronto, bro? <img src={symbol} alt="" /></h2>
        <p>Il tuo sito ti aspetta.</p>
        {mainAction}
      </section>

      {dialog !== 'closed' && !isConnected && (
        <ConnectDialog onClose={() => setDialog('closed')}>
          <LoginForm onLogin={handleLogin} sessionExpired={dialog === 'expired'} />
        </ConnectDialog>
      )}
    </main>
  )
}

/** A row that scrolls sideways. The buttons move by one card and start again after the last; nothing moves by itself. */
function Reasons() {
  const list = useRef<HTMLUListElement>(null)
  const lastMove = useRef({ target: 0, time: 0 })

  const move = (direction: 1 | -1) => {
    const row = list.current!
    const cards = [...row.querySelectorAll('li')]
    const last = cards[cards.length - 1]
    const end = row.scrollWidth - row.clientWidth
    /** Where the last card is completely in view. Browsers round positions, hence the 2 pixels here and below. */
    const lastInView = last.offsetLeft + last.offsetWidth - row.offsetLeft - row.clientWidth - 2
    const starts = cards.map((card) => Math.min(card.offsetLeft - cards[0].offsetLeft, end))
    const positions = starts.slice(0, starts.findIndex((start) => start >= lastInView) + 1)

    // During the animation of a previous click, continue from where it is going.
    const { target, time } = lastMove.current
    const current = Date.now() - time < 1000 ? target : row.scrollLeft
    const next = direction === 1
      ? positions.find((position) => position > current + 2) ?? 0
      : positions.findLast((position) => position < current - 2) ?? positions[positions.length - 1]
    lastMove.current = { target: next, time: Date.now() }
    row.scrollLeft = next
  }

  return (
    <section className="home-carousel">
      <div className="home-width home-reasons-heading">
        <h2>Cinque buoni motivi</h2>
        <button type="button" className="btn-icon" aria-label="Motivo precedente" title="Motivo precedente" onClick={() => move(-1)}><ArrowLeft /></button>
        <button type="button" className="btn-icon" aria-label="Motivo successivo" title="Motivo successivo" onClick={() => move(1)}><ArrowRight /></button>
      </div>
      {/* Focusable, so that the arrow keys scroll it. */}
      <ul className="home-reasons" ref={list} tabIndex={0} aria-label="Cinque buoni motivi">
        {reasons.map(({ Icon, title, text }) => <li key={title}><Icon /><h3>{title}</h3><p>{text}</p></li>)}
      </ul>
    </section>
  )
}

/** The logo at work: a page takes shape inside its open square, and the green dot completes it. */
function Illustration() {
  return (
    <svg className="home-illustration" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="home-outline" x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBBF24" />
          <stop offset=".3" stopColor="#F43F5E" />
          <stop offset=".65" stopColor="#A855F7" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      {/* The length is declared as 100, so that the dashes in App.css are percentages. */}
      <path className="home-outline" d="M56 14H32C20.954 14 12 22.954 12 34V62C12 73.046 20.954 82 32 82H64C75.046 82 84 73.046 84 62V42" pathLength="100" stroke="url(#home-outline)" strokeWidth="5" strokeLinecap="round" />
      <rect className="home-block" x="25" y="26" width="27" height="5" rx="2.5" fill="#24292f" />
      <rect className="home-block" x="25" y="36" width="46" height="3" rx="1.5" fill="#c2c9d1" />
      <rect className="home-block" x="25" y="42" width="36" height="3" rx="1.5" fill="#c2c9d1" />
      <g className="home-block">
        <rect x="25" y="50" width="46" height="20" rx="3" fill="#dff3eb" />
        <path d="m25 67 11-10 8 7 5-4 9 10H28a3 3 0 0 1-3-3Z" fill="#a7dcc6" />
      </g>
      <circle className="home-dot" cx="70" cy="51" r="8" fill="#10B981" stroke="#f6f8fa" strokeWidth="2.5" />
    </svg>
  )
}
