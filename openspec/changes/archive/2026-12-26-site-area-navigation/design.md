# Design

## Context

`App` renders the header, but only `SiteWorkspace` (in `SitePage.tsx`) knows the website name, because it reads the repository when the page opens. `ContentArea` renders the tabs, because their counters come from the content view that it holds. The page preview (archived change `page-preview`) already divides the content into two columns from 1100 px and covers the whole window below that width.

See `proposal.md` for motivation and `specs/` for the required behavior.

## Goals / Non-Goals

**Goals:**

- Keep each piece of state where it is today, with no additional GitHub request.
- Leave the dashboard's content untouched; only the shared header changes.

**Non-Goals:**

- A general layout system. Only the site page has a sidebar.

## Layout

```mermaid
flowchart TB
  subgraph Header["Application header (App)"]
    direction LR
    Back[Dashboard icon] ~~~ Brand[Bro CMS] ~~~ Title["Site name<br/>owner/name ↗"] ~~~ Session[User and logout]
  end
  subgraph Site["Site page"]
    direction LR
    Sidebar["Sidebar<br/>Pagine<br/>Menu (problems)<br/>Pubblicazione (changes)"] ~~~ Content["Current screen<br/>(editor, with optional preview)"]
  end
  Header ~~~ Site
```

What each site page shows:

| Site page | Header identity | Sidebar |
| --- | --- | --- |
| Loading, or repository not readable | Repository name | No |
| Activation (`adoptable`, `incomplete`, `ready-to-initialize`) | Website name if configured, otherwise repository name | No |
| `incompatible` | Repository name | No |
| `configured`, content loading or failed | Website name | No |
| `configured`, content loaded | Website name | Yes |

```mermaid
stateDiagram-v2
  [*] --> Dashboard
  Dashboard --> SiteOpening: select a site
  SiteOpening --> NoSidebar: activation, incompatible, or error
  SiteOpening --> WithSidebar: configured and content loaded
  NoSidebar --> WithSidebar: activation completed
  WithSidebar --> WithSidebar: select a section
  SiteOpening --> Dashboard: header link
  NoSidebar --> Dashboard: header link
  WithSidebar --> Dashboard: header link
```

## Decisions

### The site page fills a slot in the header

`App` keeps rendering the header and offers an empty element inside it. `SiteWorkspace` renders the identity there with a React portal.

```mermaid
sequenceDiagram
  participant A as App
  participant S as SiteWorkspace
  participant W as CMS Worker
  A->>S: headerSlot element
  S->>A: portal with repository name and address
  S->>W: openSite(owner, name)
  W-->>S: site
  S->>A: same portal, now with the website name
  Note over A,S: Leaving the site page removes the portal content
```

```tsx
// App.tsx
const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)

<header className="app-header">
  {token && isSiteOpen && <Link to="/" aria-label="Dashboard" title="Dashboard">{/* 3x3 tiles */}</Link>}
  <h1><Link to="/">Bro CMS</Link></h1>
  <div className="site-identity" ref={setHeaderSlot} />
  {/* user and logout, unchanged */}
</header>
```

```tsx
// SitePage.tsx, in SiteWorkspace
const siteName = site && 'websiteName' in site ? site.websiteName : name
const address = `${owner}/${name}`

{headerSlot && createPortal(
  <>
    <h2 title={siteName}>{siteName}</h2>
    <a href={`https://github.com/${address}`} target="_blank" rel="noreferrer" title={address}>{address}</a>
  </>,
  headerSlot,
)}
```

The name is above the repository address, in larger text. `App` renders the dashboard icon before the application name, whenever the address is that of a Site: it needs nothing from the Site itself. It is a link, so it can be opened in another tab.

The website name keeps a single owner, and it cannot remain in the header after leaving the Site or appear under another repository.

Alternatives:

- *Lift the site state into `App`*: `App` would have to clear it on every navigation, and a late response could show the wrong name.
- *Render the header in every page*: login, session errors, and the dashboard would all change.

The address is a plain link built from the route, not a GitHub API call.

### Header icons are inline SVG

Two icons do not justify an icon library. They keep the names "Dashboard" and "Esci" through `aria-label` and `title`.

### The sidebar stays in `ContentArea`

The counters come from the content view, so the navigation remains there and only its container changes. Labels, routes, `NavLink` (which sets `aria-current="page"`, also while a Page is being edited), and the accessible name "Gestione del sito" stay the same.

```tsx
<div className="site-layout">
  <nav className="site-nav" aria-label="Gestione del sito">{/* same three links */}</nav>
  <div className="site-content">{/* save error and current screen, unchanged */}</div>
</div>
```

As with the tabs today, the navigation appears once the content is loaded: before that, no section could be shown.

### Widths

| Window | Sections | Page preview |
| --- | --- | --- |
| Below 768 px | Row above the content, wrapping when needed | Covers the window |
| 768–1199 px | 13rem sidebar | Covers the window |
| From 1200 px | 13rem sidebar | Beside the editor |

- The sidebar uses `position: sticky`, so it stays visible without a separate scroll area.
- The side-by-side preview moves from 1100 px to 1200 px. At that width about 870 px remain beside the sidebar, enough for the editor's 24rem minimum and a readable preview.
- The site page uses the full window width, so that the sidebar is at its edge. Screens keep the current 860 px limit, or 1800 px with the preview open.
- Site styles are selected through `.site-layout`. Shared rules such as `.app-main` and `.page-heading` keep their values, because the dashboard uses them.
- The `.tabs` styles are removed.

## Risks / Trade-offs

- [Between 1100 and 1199 px the preview now covers the editor] → Accepted: three columns would be too narrow to use.
- [Long names could push logout out of the header] → The identity can shrink and its text is cut with an ellipsis; `title` gives the full value. On narrow screens it wraps to its own row.
- [On narrow screens the identity is below logout but precedes it in keyboard order] → Accepted: moving it would only create the same mismatch on wide screens, and the header has four links and buttons.
- [A long GitHub login could push logout out of the window] → It is cut with an ellipsis in the shared header. The dashboard changes only when the login does not fit.
- [The preview must still cover the sidebar in narrow windows] → The sidebar gets no `z-index`, so the preview stays above it. This is checked in a browser, because jsdom has no layout.
- [The `page-preview` specification describes the same screen] → Its requirements do not mention a breakpoint, so they stay valid.
