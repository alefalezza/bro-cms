# Design

## Context

The slug of a Page is its file name, and the workspace, menus, adapter, and preview use it as an identifier. The installed route receives any depth already: a build with `broPage: 'nuova/figlia/nipote'` produces the nested page and leaves developer pages in the same directory untouched. The limits are elsewhere:

- `isValidSlug` accepts one segment;
- the adapter reads `/bro/pages/*.json`, and the GitHub query reads one directory;
- the CMS route is `pages/:slug`, and the preview expects one segment.

## Goals / Non-Goals

**Goals:**

- One source for the hierarchy: the address itself.
- A move never leaves half of a section at the old address.
- Everything that can be dragged can also be done with the keyboard.

**Non-Goals:**

- A separate file describing the hierarchy.

## Decisions

### The slug is a path

```text
bro/pages/index.json                      /
bro/pages/servizi.json                    /servizi/
bro/pages/servizi/consulenza.json         /servizi/consulenza/
bro/pages/servizi/consulenza/fiscale.json /servizi/consulenza/fiscale/
```

```ts
const SEGMENT = '[a-z0-9]+(?:-[a-z0-9]+)*'
const SLUG = new RegExp(`^${SEGMENT}(?:/${SEGMENT})*$`)

/** `index` is the home page: it is valid only alone, and it has no subpages. */
export function isValidSlug(slug: string): boolean {
  return SLUG.test(slug) && (slug === 'index' || !slug.split('/').includes('index'))
}
```

Existing files are already valid. Menus and redirects keep naming a Page by its slug, now for example `servizi/consulenza`.

Alternatives:

- *A `parent` property in each Page*: the file name and the address would differ, two Pages could claim the same address, and circles would be possible.
- *A file with the whole tree*: every new Page would change a shared file and cause conflicts, and Pages added by developers would be missing from it.

### The tree is calculated from addresses

```ts
export interface PageNode {
  slug: string
  /** Null when only the address of a subpage contains this segment. */
  page: PageView | null
  children: PageNode[]
}

export function buildPageTree(pages: PageView[]): PageNode[]
```

```mermaid
flowchart TD
  H["Home /"]
  S["Servizi /servizi/"] --> C["Consulenza /servizi/consulenza/"] --> F["Fiscale /servizi/consulenza/fiscale/"]
  N["notizie (no Page)"] --> E["Evento /notizie/evento/"]
```

A parent does not need to be a Page. A segment without one is shown with the action **Crea pagina**, unless a developer page is there. The home page comes first and has no subpages; the others are sorted by address. The state of collapsed branches lasts while the Site is open and is not saved.

### A move includes the subpages

```mermaid
sequenceDiagram
  actor User
  participant E as Page editor
  participant W as Content workspace
  participant S as Draft store
  User->>E: new parent and last part of the address
  E-->>User: "Verranno spostate anche 3 sottopagine"
  User->>E: confirm
  E->>W: move-page(servizi, azienda/servizi)
  W->>W: check every new address
  alt one is invalid or in use
    W-->>E: refusal naming that address, nothing changed
  else all free
    W->>S: all Pages, deletions, menus, redirects in one transaction
    S-->>W: saved
    W-->>E: updated view
  end
```

Every action now works on a copy of the drafts, and the draft store saves the difference in one IndexedDB transaction. Today a move saves them one after the other, which for a section could leave it divided if the browser stops halfway.

```ts
/** Slugs before and after moving a Page with its subpages. */
export function planPageMove(slugs: string[], slug: string, newSlug: string): { slug: string; newSlug: string }[]
```

- A Page cannot move below itself.
- A Page with subpages cannot become the home page.
- Each Page that was published gets its own redirect, with the rules of `page-redirects`.
- Each moved Page stays a separate change in Publishing and can be discarded alone. If another draft now uses the address to which the Page returns, that draft is discarded as well, and the confirmation names it: otherwise the text of one of the two Pages would be lost.
- Discarding menus or redirects changes only that list. The published version uses published slugs, so pending moves are applied to it once; the other list already has current slugs.
- Actions that involve several drafts first reread the store, because another tab may have moved other Pages.
- Discarding a new Page at the previous address of a moved one does not undo that move.
- Discarding only the menu or redirect changes keeps their items on Pages that have pending moves or deletions.
- Deleting a Page leaves its subpages at their addresses, below a segment without a Page. The confirmation says so. Deleting a whole section at once would be too easy to do by mistake.

### Page screens

- `Pagine` shows nested lists. Each row has a button that collapses its branch, the title, address, state, and **Aggiungi sottopagina**.
- The forms for a new Page and for changing the address have two fields: **Sotto** (nothing, a Page, or a known segment) and **Indirizzo**, which is only the last part. The full address is shown below.
- The CMS route becomes `pages/*`, because the slug contains `/`.

### Menus: a tree that can be dragged

```ts
export type DropPosition = 'before' | 'inside' | 'after'

/** Returns the same items when the target is the item itself or one of its descendants. */
export function moveItem(items: MenuItem[], from: ItemPath, target: ItemPath, position: DropPosition): MenuItem[]

/** Menu items for the chosen Pages; a Page goes below its nearest chosen ancestor. */
export function menuItemsForPages(tree: PageNode[], chosen: ReadonlySet<string>): MenuItem[]
```

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Dragging: press on the handle and move
  Dragging --> Dragging: over another item, show the position
  Dragging --> Idle: release on a valid position, item moved
  Dragging --> Idle: Escape, or release elsewhere, nothing changed
```

- Each item has a handle. The upper and lower quarters of a row mean before and after; the middle means inside. A line or a highlight shows the result before release.
- Pointer events are used instead of the HTML drag API, which does not work with touch screens. No library is added.
- The arrow buttons remain and do the same operations. A live region announces the new position after a move.
- **Aggiungi pagine** shows the Page tree with checkboxes. Selecting a Page selects its subpages, which can then be excluded. Pages already in the menu are marked but can be added again.
- Each item also gets **Aggiungi voce sotto**.

After items are added, the menu is independent: moving a Page updates the destination, not the position in the menu.

### Reading Pages from GitHub

`readContent` uses the paths of the tree that has already been read and downloads the texts by blob in groups of 50, with the existing `readTexts`. This finds every depth and costs no additional request for Sites with up to 50 content files.

### Updating the installed adapter

An older adapter ignores nested files, whoever added them, so the update is due as soon as the Site has a subpage and something is published. The new adapter also reads files that the older one ignored: they are all checked before the commit. Without the update, a menu that names one stops the build. `content.ts` and `contract.ts` are marked "Managed by Bro: upgrades replace this file", but until now nothing replaced them.

```mermaid
flowchart TD
  P[Publication contains a subpage] --> S{Installed files current?}
  S -->|yes| C[Commit content]
  S -->|no| K{Is each one a version released by Bro?}
  K -->|yes| U[Commit content and updated files]
  K -->|no| A[Explain that a technician changed them and ask for confirmation]
  A -->|confirmed| U
  A -->|declined| N[Nothing published]
```

Git identifies content by its hash and the tree already contains the hash of every file, so the comparison needs no download. Bro keeps the hashes of the versions it has released:

```ts
/** Git hashes of the released versions, from the oldest to the current one. */
export const adapterVersions: Record<string, string[]> = { 'bro/astro/content.ts': [/* … */], 'bro/astro/contract.ts': [/* … */] }
```

The last hash is the current version: a test fails when an installed file changes and its hash has not been added. The update is needed when a subpage is added or changed. A custom file is left alone when the Site already publishes subpages, because it evidently supports them. The preview uses the updated files before publication. Files outside `bro/astro/` are never replaced. A replaced version remains in the Git history.

Alternative: *update the adapter whenever a Site opens*. Rejected, because reading a Site must not write to it.

## Risks / Trade-offs

- [Moving a large section creates many changes] → They are one commit, and Publishing lists each Page.
- [A developer page below a moved section stays at its address] → The confirmation names the known ones.
- [A menu keeps its order after Pages move] → Intended: menus are editorial choices.
- [Sites activated during development may contain versions with unknown hashes] → They go through the confirmation, once.
- [Dragging is hard to test without layout] → `moveItem` and `menuItemsForPages` are tested as logic, the buttons in jsdom, and dragging in a real browser.
