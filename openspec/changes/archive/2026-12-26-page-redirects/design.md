# Design

## Context

A Page's address is its file name. `move-page` in the content workspace already writes the new file, deletes the old one, remembers the origin of the move, and updates the menus. Activated Sites contain a route, `src/pages/[...broPage].astro`, which builds Bro Pages and which Bro never overwrites.

GitHub Pages serves only files: it cannot answer with a 301 status. Astro solves this for static sites by writing an HTML page that sends the browser to the destination at once.

See `proposal.md` for motivation and `specs/` for the required behavior.

## Goals / Non-Goals

**Goals:**

- No action required from the User for the common case, a changed address.
- Never hide a page behind a redirect.
- Work on Sites already activated, without changing their files.

**Non-Goals:**

- Real HTTP redirects. A later FTP deployment could generate server rules from the same data.

## Decisions

### One file, with destinations stored like menu items

```json
[
  { "from": "/chi-siamo/", "slug": "azienda" },
  { "from": "/listino.html", "url": "https://example.com/listino" }
]
```

```ts
// site/bro/astro/redirects-contract.ts, shared by the CMS and the adapter
export interface Redirect extends JsonObject {
  /** Address inside the Site, without the base path of GitHub Pages. */
  from: string
  /** Exactly one of `slug` (a Bro Page) and `url` (any other destination) is present. */
  slug?: string
  url?: string
}

export type RedirectProblem = 'from-invalid' | 'from-duplicated' | 'from-is-file' | 'destination' | 'loop'

export function parseRedirects(value: unknown, pageSlugs: Iterable<string>, path?: string): Redirect[]
```

A destination that names a Page follows it when its address changes, so moving a Page several times never creates a chain. Unknown properties are preserved.

`from` starts with `/` and contains letters, digits, `-`, `.`, `_`, `~`, and `/`, without `.` or `..` segments. `index.html` as a segment and the error pages (`/404`, `/404.html`, `/500`, `/500.html`) are refused, because the build writes those files for other pages and would fail; `/vecchia/` already answers for `/vecchia/index.html`. Two addresses that differ only by the final `/` are the same address; letter case matters, as on GitHub Pages.

### Automatic changes

```mermaid
flowchart TD
  M[Address of a Page changes from A to B] --> T[Redirects to the Page stay on it]
  T --> P{Is A published on GitHub?}
  P -->|no| S
  P -->|yes| D{Does a developer page use A?}
  D -->|yes| S
  D -->|no| R[Redirect A to the Page, replacing any redirect from A]
  R --> S[Remove a redirect from B to the Page itself]
```

| Event | Effect on redirects |
| --- | --- |
| Published Page moves from A to B | A leads to the Page |
| It moves again to C, before or after publishing | A leads to the Page; so does B, only if B was published |
| It returns to A | The redirect from A to itself is removed |
| Address change discarded | Same rule: the Page is back at A, so its redirect is removed |
| Page never published moves | No redirect: nobody knows the old address |
| Page moves from an address that a redirect cannot use, such as `/404/` | No redirect |
| Page deleted, or creation discarded | Redirects that lead to it are removed, like its menu items. Discarding the deletion does not bring them back; discarding the Redirect change does |
| Redirect change discarded while Pages have pending moves or deletions | The redirects of GitHub return and follow those Pages; the automatic redirect does not return |
| New Page created at A, then moved | No redirect: A belongs to the Page that was published there |
| Page created at an address with a redirect | The redirect is kept but inactive, and the tool says so |

```mermaid
sequenceDiagram
  actor User
  participant E as Page editor
  participant W as Content workspace
  participant G as GitHub
  User->>E: change address
  E->>W: move-page(slug, newSlug)
  W->>W: write the Page, delete the old file
  W->>W: update menus
  W->>W: update redirects (draft of bro/redirects.json)
  W-->>E: view with the new redirect
  E-->>User: "Il vecchio indirizzo /chi-siamo/ porterà qui"
  User->>W: publish
  W->>G: one commit: Page, menus, redirects, missing support files
```

```ts
/** After a move. `publishedAddress` is the address that visitors may know, or null. */
export function movePageInRedirects(redirects: Redirect[], move: { slug: string; newSlug: string; newAddress: string; publishedAddress: string | null }): Redirect[]
export function removePageFromRedirects(redirects: Redirect[], slug: string): Redirect[]
```

Redirects use a single draft, like menus: the same conflict detection, discard, and retry apply. If the file cannot be read, the move succeeds, the tool explains that a technician must correct the file, and publishing is refused by the existing validation.

### A second route, whose name sorts last

```astro
---
// site/src/pages/[...zBroRedirect].astro
/** Static pages that lead old addresses to new ones. The name sorts last, so every other page takes precedence. */
import { getBroRedirects } from '../../bro/astro/redirects'

export const prerender = true

export function getStaticPaths() {
  return getBroRedirects().map(({ from, to }) => ({ params: { zBroRedirect: from }, props: { to } }))
}

return Astro.redirect(Astro.props.to, 301)
---
```

`getBroRedirects` validates the file, removes the outer slashes from `from` (`undefined` for the home page), adds the base path to destinations with the existing `siteUrl`, and encodes characters that Astro cannot send in a header, such as `’`. It does not refuse circles, which do not break a build: only the CMS knows which redirects developer pages make inactive.

Astro gives precedence to static routes, then compares dynamic ones; among equal patterns such as `[...slug]` and `[...zBroRedirect]`, the alphabetical order of the parameter decides. This was verified with real builds of a sample project:

| Address used by | Astro 5 | Astro 6.4.8 | Astro 7.5.3 |
| --- | --- | --- | --- |
| Nothing else: redirect page written | yes | yes | yes |
| A Bro Page: the Page wins | yes | yes | yes |
| A developer `[...slug]` route: the page wins with `zBroRedirect` | yes | yes | yes |
| The same route with the name `broRedirect` | **redirect wins** | **redirect wins** | **redirect wins** |

The output is Astro's own redirect page, with an immediate `meta refresh`, a canonical link, `noindex`, and a visible link. The development server of Astro 7 answers 301.

The route is always at the root of `src/pages`, also when Bro Pages have a prefix, because old addresses can be anywhere. `hasCatchAllRoute` must ignore it, as it already ignores Bro's page route.

Alternatives:

- *`redirects` in `astro.config`*: requires editing a file written by developers.
- *Extend `[...broPage].astro`*: Sites already active contain a copy that Bro must not overwrite, and with a prefix it cannot serve addresses outside it.
- *HTML files in `public/`*: they would win over real pages and would not know the base path.

### Sites already active receive the missing files when needed

New Sites install these files at activation:

- `bro/astro/redirects-contract.ts`
- `bro/astro/redirects.ts`
- `src/pages/[...zBroRedirect].astro`

`bro/redirects.json`, the fourth, is created with the first redirect. On a Site activated earlier, the publication that includes redirects adds the missing files to the same commit. It never replaces one that exists. The publishing list says so before the User confirms. The new modules import only what the installed `content.ts` and `contract.ts` already export.

Alternative: *a separate upgrade step*. Rejected, because the User would publish redirects that do nothing until they complete it.

### Problems and notices

| Situation | Effect |
| --- | --- |
| Invalid or duplicated old address, missing destination | Marked; publishing unavailable |
| Redirects that lead to each other in a circle, through any number of steps | Marked; publishing unavailable |
| Old address of a file in `public/` or of a developer endpoint such as `src/pages/rss.xml.ts`, or below one | Marked; publishing unavailable: the build would fail |
| A Bro Page or a developer page uses the old address | Notice: the page is shown and the redirect is inactive |

### Interface

- The sidebar becomes Pagine, Menu, **Redirect**, Pubblicazione, with the number of redirects to correct.
- The section starts with a form: **Vecchio indirizzo**, **Destinazione** (a Page or "Altro indirizzo", as in menus), and **Aggiungi redirect**. It adds only a complete, valid redirect and otherwise explains the reason.
- Below, one row for each redirect, with the same controls, its notice or problem, and **Elimina**. Changes are saved as drafts at once.
- In the Page settings, the text about external links now says that the old address keeps working. After a move, the editor shows the redirect that was created.
- Publishing lists **Redirect** as one change and links to the section.

## Risks / Trade-offs

- [A static redirect is not a 301 status] → Search engines document an immediate `meta refresh` as a permanent redirect. The page also contains a normal link for browsers that ignore it.
- [Query strings and fragments of the old link are lost] → Accepted: static pages cannot carry them without scripts.
- [Dynamic developer routes are unknown to Bro] → The build still gives them precedence; only the notice is missing.
- [Alphabetical precedence is not documented for this case] → Task 1.3 keeps it verified with the build of a sample project. A developer parameter that sorts after `zBroRedirect` would lose precedence, which is unlikely.
- [Creating a redirect from an address that another redirect used replaces it] → Discarding the move does not bring the earlier one back.
- [With `build.format: 'file'` in the Astro configuration, an old address such as `/listino.html` becomes `listino.html.html`] → Not supported; Bro does not read that setting.
- [Old addresses with accents or spaces] → Not accepted in this version, because their encoding differs between servers.
