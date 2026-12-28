import { EyeOff, HeartHandshake, LayoutGrid, LogIn, PiggyBank, ShieldCheck, Sparkles } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom'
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
  { Icon: EyeOff, title: 'Privato', text: 'Bro non ha un server: il tuo browser parla direttamente con GitHub e il token resta lì. Niente cookie, niente statistiche.' },
  {
    Icon: HeartHandshake, title: 'Open source',
    text: <>Il codice è pubblico, con <a href={`${repositoryUrl}/blob/master/LICENSE`} target="_blank" rel="noreferrer">licenza MIT</a>. I contenuti sono file nel tuo repository: se un giorno ci lasciamo, resta tutto a te.</>,
  },
]

const steps = [
  { title: 'Connetti', text: 'Crei un token su GitHub, con nome e permessi già compilati, devi solo scegliere i repository da gestire.' },
  { title: 'Modifica', text: <>Parti da un repository vuoto o dal tuo sito {astro}, dalla versione 5 in poi. Le modifiche restano nel tuo browser finché non decidi tu.</> },
  { title: 'Pubblica', text: <>Un clic: GitHub costruisce il sito e lo mette online. <br />Attivi GitHub Pages nelle impostazioni del repository e sei pronto a pubblicare.</> },
]

const audiences = [
  {
    title: 'Se gestisci i contenuti',
    items: [
      'Pagine fatte di sezioni, con testi e immagini',
      'Anteprima con i componenti e lo stile del tuo sito',
      'Menu da riordinare trascinando le voci',
      'Più lingue, se ti servono',
      'Se cambi un indirizzo, quello vecchio continua a funzionare',
    ],
  },
  {
    title: 'Se sviluppi il sito',
    items: [
      <>Il progetto {astro} resta tuo, in un normale repository</>,
      'Bro aggiunge i suoi file e non sostituisce i tuoi',
      'Decidi tu quali sezioni offrire e come appaiono',
      'Pubblichi su GitHub Pages o sul tuo hosting, via FTP',
      'Ogni pubblicazione è un commit nella storia del repository',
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
            <h1>Il CMS che ti dà una mano, <em>con leggerezza</em>.</h1>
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

      <section className="home-width">
        <h2>Cinque buoni motivi</h2>
        <div className="home-reasons">
          {reasons.map(({ Icon, title, text }) => <div key={title}><Icon /><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </section>

      <section className="home-width">
        <h2>Tre passi e sei online</h2>
        <ol className="home-steps">
          {steps.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
      </section>

      <section className="home-width">
        <h2>Va d’accordo con tutti</h2>
        <div className="home-audiences">
          {audiences.map(({ title, items }) => (
            <div key={title}><h3>{title}</h3><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
          ))}
        </div>
      </section>

      <section className="home-end">
        <h2>Pronto, bro?</h2>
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
