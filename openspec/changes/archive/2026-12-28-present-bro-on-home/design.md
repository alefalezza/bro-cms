# Design

## Context

- `Shell` in `src/App.tsx` shows `LoginForm` when there is no token. The token is read from `localStorage` during the first render, so a connected User never sees the form.
- `LoginForm` contains the title, the instructions, and the form in a `card`. `sessionExpired` makes it start with the error `unauthorized`.
- Screens are addressed after `#` (`HashRouter`), so links such as `#come-funziona` would change route.
- `index.html` loads Outfit from Google Fonts, the only request to third parties before the connection. Bro has no cookies and no statistics.
- `visual-style`, already implemented, defines the green, the solid buttons, and the icons (`lucide-react`). It has no gradients. `publish-user-guide` adds the guide at `documentation/` and its icon in the header.
- The menu of a Site is at least as tall as the window (`.site-layout`, `min-height: calc(100vh - 8.25rem)`), so that its button is at the bottom.

## Goals / Non-Goals

**Goals:**

- Keep all the texts in one component, easy to review and correct.
- Reuse the buttons, colors, and icons of the other screens.

**Non-Goals:**

- A separate website or a second build: the address of Bro stays the same for new and connected Users.
- Links to parts of the page.

## Decisions

### Structure

```mermaid
flowchart TD
  Shell --> Footer[Footer: on every screen]
  Shell -->|token| Session[Session: dashboard and Sites]
  Shell -->|no token, or address /about| Home[HomePage]
  Home --> Texts[Five parts, two buttons Connetti GitHub]
  Home -->|open| Dialog[ConnectDialog]
  Dialog --> Form[LoginForm: instructions and field]
  Form --> Auth[useGitHubAuth.login]
```

`HomePage` replaces `LoginForm` in `Shell` and owns the state of the dialog. When the token arrives, the address already open decides the screen. The only exception is `/about`, which would show the presentation again: there `HomePage` goes to `/` after a successful connection. The window returns to the top when `HomePage` appears, at each navigation on it, and when it goes away, because the footer and the buttons at the end of a page would leave the next screen scrolled down.

```mermaid
stateDiagram-v2
  [*] --> Closed: first visit or logout
  [*] --> Expired: saved token rejected
  Closed --> Open: Connetti GitHub
  Open --> Closed: Chiudi or Escape
  Expired --> Closed: Chiudi or Escape
  Open --> Checking: Connetti
  Expired --> Checking: Connetti
  Checking --> Open: error, shown in the dialog
  Checking --> Closed: Chiudi or Escape, attempt abandoned
  Checking --> [*]: token accepted, HomePage removed
```

```tsx
/** `expired` also shows why GitHub has to be connected again. */
const [dialog, setDialog] = useState<'closed' | 'open' | 'expired'>(sessionExpired ? 'expired' : 'closed')
```

The state is only initialized from `sessionExpired`, and `HomePage` starts again when a session begins or ends. A token rejected at `/about` therefore opens the dialog, while a late answer of the Worker after a logout opens nothing.

### Address of the presentation

`Shell` shows `HomePage` when there is no token or the address is `/about`. The choice is outside `Session`, so the page waits neither for the Worker nor for GitHub.

```tsx
const isAbout = useMatch('/about') !== null

{token && !isAbout
  ? <Session api={api} token={token} headerSlot={headerSlot} />
  : <HomePage key={String(token !== null)} isConnected={token !== null} onLogin={login} sessionExpired={sessionExpired} />}
```

With a session, `HomePage` replaces the two buttons with the link **Vai ai tuoi siti** and never opens the dialog. Leaving a Site through the footer behaves like the Dashboard link: drafts stay in the browser. At `/about` no `Session` has given the token to the Worker, so logout does it before counting the drafts.

Alternative: always at `/`, with the list of sites elsewhere. It would change the address that Users have saved.

### Footer

```tsx
export function Footer() {
  return (
    <footer className="app-footer">
      <img src={symbol} alt="" />
      <Link to="/about">Che cos’è Bro</Link>
      <a href="documentation/" target="_blank" rel="noreferrer">Guida</a>
      <a href={repositoryUrl} target="_blank" rel="noreferrer"><GitHubMark />GitHub</a>
    </footer>
  )
}
```

- It is the last child of `.app`, which is already a column as tall as the window: `margin-top: auto` keeps it at the bottom of short screens.
- The symbol is `favicon.svg`, shown as an image: inline, its gradient would need an identifier that is unique in the page.
- `lucide-react` no longer has icons of brands, so the mark of GitHub is a small inline SVG, drawn with `currentColor`.
- `repositoryUrl` is `https://github.com/alefalezza/bro-cms`, in one constant shared with the link to the license.
- From 768 pixels the footer has a fixed height, `--footer-height`, and the menu of a Site leaves room for it: `min-height: calc(100vh - 8.25rem - var(--footer-height))`. Below, the links wrap and the menu does not use that height.
- The preview over the editor already hides everything else with `visibility: hidden`, the footer included.
- The icon "Guida" of the header stays: it is visible without scrolling.

### Native `<dialog>`

`showModal()` gives the backdrop, blocks the page behind, handles Escape, and returns the focus, without a library.

```tsx
export function ConnectDialog({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const element = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  // No cleanup: in StrictMode the late `close` event would close the dialog just reopened.
  useEffect(() => {
    if (element.current!.open) return
    element.current!.showModal()
    title.current!.focus()
  }, [])

  return (
    <dialog ref={element} className="dialog" aria-labelledby="connect-title" onClose={onClose}>
      <button type="button" className="btn-icon" aria-label="Chiudi" title="Chiudi" onClick={() => element.current!.close()}><X /></button>
      <h2 id="connect-title" ref={title} tabIndex={-1}>Connetti GitHub</h2>
      {children}
    </dialog>
  )
}
```

- `HomePage` renders it only while open, so closing also discards the text in the field.
- The button closes through the element, not through the state: this way the browser returns the focus before React removes the dialog.
- The focus starts on the title, not on the field: the instructions come first, and on a telephone the keyboard would cover them.
- A click on the backdrop does nothing, which is the default of `showModal()`.
- The dialog keeps its own background, rounded corners, and shadow. The rule of `visual-style` about blocks without boxes concerns those inside a screen.
- jsdom has no `showModal` and `close`: the tests add a minimal version that sets `open`, sends `close`, and is shared in `src/test/`. Escape, focus, and the blocked page are checked in a browser.

### Abandoning a connection

`login` receives an `AbortSignal` and ignores the answer if the dialog was closed meanwhile. The request itself is not interrupted: it only reads the User.

```ts
const login = useCallback(async (personalAccessToken: string, signal: AbortSignal) => {
  const userData = await validateGitHubToken(personalAccessToken)
  // The User closed the dialog meanwhile.
  if (signal.aborted) return
  storeToken(localStorage, personalAccessToken)
  setSessionExpired(false)
  setUser(userData)
  setToken(personalAccessToken)
}, [])
```

`isLoading` moves from the hook to `LoginForm`, which is mounted again at each opening, so an abandoned attempt leaves no wait behind. `LoginForm` creates one `AbortController` for each submission and aborts it when it is unmounted.

Alternative: preventing the dialog from closing during the check. Browsers close it anyway at the second Escape, and with a slow GitHub the User would be stuck.

### Typeface included in Bro

`@fontsource/outfit/latin-900.css` is imported in `src/main.tsx` and the three `<link>` elements disappear from `index.html`. Vite publishes the file beside the others with a relative address, and `font-display: swap` shows the text at once. The same typeface is used for the logo and for the large headings of the page; texts stay in the typeface of the interface.

`make-bro-installable` needs the same file to work offline: the first of the two changes adds it.

Alternative: the system typeface everywhere. It would need no file, but it would change the logo.

### Appearance

The logo is an open square with a green dot at its center. The page uses it as its visual idea: the open square is the site, the dot is Bro at work inside it.

| Part | Appearance |
| --- | --- |
| Top | Text on the left and illustration on the right from 768 pixels, one column below. `h1` in Outfit 900, `clamp(2.25rem, 6vw, 4rem)`, with "non un canone" filled by `--gradient-primary`. Background with a wide, very light halo in the colors of the logo |
| Illustration | The open square of the logo, large, with a small page inside: a title, two lines of text, an image. On opening, the outline is drawn, the blocks of the page appear one after the other, and the green dot arrives last with a small bounce. About 1.5 seconds, once |
| Five reasons | A grid of columns without boxes, each with an icon in the darker green above its heading. Three and two columns from 1024 pixels, two from 640, one below |
| Three steps | Large numbers in Outfit with the gradient, joined by a line that ends with the green dot |
| For whom | Two columns separated by a line, each with a short list |
| End | Band with `--gradient-soft`, heading, and button. The links are in the footer that follows |

- The width is 1080 pixels, more than the 860 of the other screens; paragraphs stay below 60 characters per line.
- The two gradients are defined only for this page, on its outer element. The rest of Bro, and every button of the page, keeps the solid colors of `visual-style`.

  ```css
  .home {
    /* Darker than the logo, whose yellow has only 1.6:1 as text. */
    --gradient-primary: linear-gradient(135deg, #c2410c, #e11d48 35%, #9333ea 70%, #0e7490);
    --gradient-soft: linear-gradient(135deg, rgb(251 191 36 / .12), rgb(244 63 94 / .1) 35%, rgb(168 85 247 / .1) 70%, rgb(6 182 212 / .12));
  }
  ```

- The four colors of `--gradient-primary` have at least 4.4:1 on the background of the page, more than the 3:1 required by large text. In forced-colors mode the gradient on text is removed, so that the text stays visible.
- The illustration is inline SVG, animated with CSS and hidden from assistive technologies. With reduced motion it starts complete.
- Icons: `Sparkles` (simple), `PiggyBank` (free), `ShieldCheck` (secure), `EyeOff` (private), `HeartHandshake` (open source). They mark texts, not functions, so they do not repeat those of the buttons, except `LogIn` on **Connetti GitHub**.

### Texts

Informal, short, with one joke at a time and never at the expense of clarity. These are the texts to implement:

**Top**

> # Il CMS che ti dà una mano, non un canone.
>
> Bro è un CMS gratuito e open source per siti statici, che funziona interamente nel tuo bro...wser.
> Puoi modificare **pagine** e **menu**, gestire contenuti **multilingua**, GitHub li mette online automaticamente. Niente server, niente database, niente abbonamenti.
>
> [Connetti GitHub] · Leggi la guida
>
> Ti serve solo un account GitHub. I siti sono costruiti con Astro.

**Cinque buoni motivi**

| Heading | Text |
| --- | --- |
| Semplice | Scrivi, guardi l'anteprima, premi Pubblica. Bro si usa dal browser: non c'è niente da installare. |
| Gratis, davvero | Bro non costa nulla e non ha versioni a pagamento. Anche GitHub Pages è gratis, con un repository pubblico. |
| Sicuro | Il sito è fatto di file statici: nessun database e nessun pannello di amministrazione da attaccare. Bro accede solo ai repository che scegli tu. |
| Privato | Bro non ha un server: il tuo browser parla direttamente con GitHub e il token resta lì. Niente cookie, niente statistiche. |
| Open source | Il codice è pubblico, con [licenza MIT]. I contenuti sono file nel tuo repository: se un giorno ci lasciamo, resta tutto a te. |

**Tre passi e sei online**

1. **Connetti** — Crei un token su GitHub, con nome e permessi già compilati, e scegli i repository da gestire.
2. **Modifica** — Parti da un repository vuoto o dal tuo sito Astro, dalla versione 5 in poi. Le modifiche restano nel tuo browser finché non decidi tu.
3. **Pubblica** — Un clic, un commit: GitHub costruisce il sito e lo mette online. Solo la prima volta attivi GitHub Pages nelle impostazioni del repository.

**Va d'accordo con tutti**

| Se gestisci i contenuti | Se sviluppi il sito |
| --- | --- |
| Pagine fatte di sezioni, con testi e immagini | Il progetto Astro resta tuo, in un normale repository |
| Anteprima con i componenti e lo stile del tuo sito | Bro aggiunge i suoi file e non sostituisce i tuoi |
| Menu da riordinare trascinando le voci | Decidi tu quali sezioni offrire e come appaiono |
| Più lingue, se ti servono | Pubblichi su GitHub Pages o sul tuo hosting, via FTP |
| Se cambi un indirizzo, quello vecchio continua a funzionare | Ogni pubblicazione è un commit nella storia del repository |

**End**

> ## Pronto, bro?
>
> Il tuo sito ti aspetta. Il conto no.
>
> [Connetti GitHub]

**Footer, on every screen**: Che cos'è Bro · Guida · GitHub

**With a session**, both buttons become **Vai ai tuoi siti**. The heading "Pronto, bro?" and its text stay.

**Document**: title "Bro CMS: il CMS gratuito e open source per siti statici", description "Modifica pagine e menu del tuo sito statico dal browser e pubblicali con GitHub. Senza server, senza abbonamenti, senza tracciamenti." The same texts are declared as `og:title` and `og:description`.

Every "Astro" in the page is a link to `https://astro.build/`, in a new tab.

The texts of the dialog are those of the current form.

## Risks / Trade-offs

- [Whoever has to connect again needs one more click] → Only after a logout: a saved token skips the page, and a rejected one opens the dialog by itself.
- [A claim stops being true when Bro or the conditions of GitHub change] → The claims are in one component, the `Accurate claims` requirement covers them, and a test checks that `index.html` names no other server.
- [Whoever hosts Bro may log visits, as GitHub Pages does] → The page speaks of what Bro does ("Bro non ha un server", "niente statistiche"), not of its host.
- [`publish-user-guide` also modifies "Dashboard unchanged"] → Its text is included here, and it has to be archived first.
- [The footer takes height from the screens of a Site] → One low row, below the content; the menu and the preview beside the editor stay in view while scrolling.
- [The page is generated by scripts, so some search engines see only title and description] → Enough for now; prerendering would complicate the build.
- [The typeface adds a file to download] → A few tens of kB at most, only the Latin characters of one weight, and it does not delay the text.
