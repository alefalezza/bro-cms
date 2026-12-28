# Design

## Context

All the styles are in `src/index.css` (variables) and `src/App.css` (classes). There is no component for buttons: about 50 `<button>` elements use the classes `btn-primary`, `btn-secondary`, `btn-danger`, `btn-icon`, and `btn-tool`. The boxes come from `card`, `site-item`, `list-item`, and `add-pages`. The logo uses the gradient `#FBBF24` → `#F43F5E` → `#A855F7` → `#06B6D4`, from the top left corner to the bottom right, and the green `#10B981` for its dot.

The preview is beside the editor from 1200 pixels, and covers it below that width (`App.css`). `PageEditor` keeps whether it is open in a boolean that starts as `false`.

## Goals / Non-Goals

**Goals:**

- Change the appearance mostly in the two stylesheets, keeping the current class names.
- Keep the accessible name of every button, so that the guide and the tests that use the names stay valid.

**Non-Goals:**

- A library of components, or a `Button` component: the classes already give one place to change.

## Decisions

### Two shades of green

The green of the logo has a contrast of 2.5:1 on white, too low for text (4.5:1) and for the outline of a field (3:1). It is therefore used for surfaces and marks, and a darker shade for text and outlines.

| Variable | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--color-primary` | `#10B981` | Counters, current tab, drop position | 5.8:1 with the text color `#24292f` on it |
| `--color-primary-text` | `#047857` | Links, current section, focus outline | 5.5:1 on white, 5.1:1 on the page |
| `--color-primary-text-hover` | `#065F46` | Links under the pointer | 7.7:1 on white |

The counter of unpublished changes changes from white to dark text. The badge "adoptable" stays light blue: it reports a state and must remain different from the green "configured". The unused variable `--color-border-accent` is removed.

### Solid, light colors for the buttons

| Variable | Value | Use | Contrast of the text |
| --- | --- | --- | --- |
| `--color-primary` | `#10B981` | Main action, chosen device | 5.8:1 |
| `--color-primary-hover` | `#34D399` | The same under the pointer | 7.6:1 |
| `--color-button`, `--color-button-hover` | `#DFF3EB`, `#CBEADD` | Other buttons | 12.7:1, 11.4:1 |
| `--color-button-danger`, `--color-button-danger-hover` | `#FDE8EA`, `#FAD5D9` | Deletions, with red text | 6.7:1, 5.8:1 |
| `--color-primary-soft` | The green at 10% | Rows, current section, and icons of the header under the pointer | 4.7:1 or more |

The text on the green is dark, because white would have only 2.5:1.

Alternative: gradients with the hues of the logo, full for the main actions and very light for the others. They were implemented first, and the User found them too showy.

### Classes of buttons

| Class | Appearance |
| --- | --- |
| `btn-primary` | `--color-primary`, dark text |
| `btn-secondary`, `btn-icon`, `btn-tool` | `--color-button`, text color |
| `btn-danger` | `--color-button-danger`, red text |
| Any of them `:disabled` | The light background, dimmed as today |
| `btn-tool[aria-pressed="true"]` | `--color-primary`, dark text |
| `header-icon`, `section-toggle` | No background; `--color-primary-soft` under the pointer |

- All have `border:0`. Their padding grows by one pixel so that sizes do not change.
- Without borders, `:focus-visible` gets one rule for buttons, links, and summaries: a 2-pixel outline in `--color-primary-text`, 2 pixels away from the element.
- Checkboxes and file fields get the same outline, and `accent-color` replaces the blue of the browser.
- In forced-colors mode browsers replace the backgrounds, so buttons get a transparent border there, which the browser then draws. The chosen device gets a thicker one.
- `LoaderMark` appears only for real waits: login, list of Sites, activation, saving languages and destination, publishing, refreshing, retrying a deployment, and loading an image. Changes to the drafts, such as "Crea pagina" or "Scarta", are so short that the symbol would only flash.
- `LoaderMark` takes the color of the text only on an enabled `btn-primary`; on the light backgrounds it keeps the colors of the logo.

### Fields without borders

| State of `.input` | Appearance | Contrast |
| --- | --- | --- |
| At rest, under the pointer | `--color-field` `#E9EEF2`, `--color-field-hover` `#E1E8ED` | Text 12.5:1, 11.8:1; placeholder 5.5:1, 5.1:1 |
| Focused | White, with an outline in `--color-primary-text` | 5.5:1 for the outline |
| Wrong value | `--color-field-invalid` `#FDECEE`, with a thin outline in `--color-danger`; white when focused, with the outline still red | 4:1 or more for the outline |

- The fields are gray and the buttons green, so that they cannot be confused.
- `select` draws the arrow of the icons in place of the one of the browser. In forced-colors mode it keeps the one of the browser, and fields get a border, like the buttons.

- `textarea` uses `field-sizing: content` with a `min-height` in lines (`lh`). `rows` has the same number of lines, for browsers without it. The User can still resize it by hand: from then on it keeps the chosen height until the section is closed. The formatting buttons are `sticky`, because a long text would leave them out of view.

Alternative for the height: measuring `scrollHeight` with JavaScript at every change. It also has to follow the width of the window and of the preview, which CSS does by itself.

Alternative: white fields. Without a border they would almost disappear on the page (1.06:1).

### Icons from `lucide-react`

The logout icon already has the style of this set: 24 by 24, outline of 2, round ends. Only the imported icons enter the bundle, and each is hidden from assistive technologies by default. The license is ISC, compatible with MIT.

Alternative: about 35 inline drawings, as in the header. It avoids a dependency, but adds paths that nobody can review. The existing icons of the header stay as they are.

```tsx
<button type="button" className="btn-primary"><FilePlus />Nuova pagina</button>
<button type="submit" className="btn-primary">{isSaving ? <LoaderMark /> : <Save />}{isSaving ? 'Salvataggio...' : 'Salva lingue'}</button>
```

The size (1.1em) and the distance from the text come from CSS, through `inline-flex` and `gap` on the buttons. The margin of `LoaderMark` is removed inside buttons.

| Function | Buttons | Icon |
| --- | --- | --- |
| Create a Page or translation | Nuova pagina, Crea pagina, Crea traduzione | `FilePlus` |
| Add | Aggiungi voce, Aggiungi redirect, Aggiungi lingua, Aggiungi a {campo}, Aggiungi N pagine, Crea menu, Crea il menu principale, Crea vuoto | `Plus` |
| Add below | Aggiungi sottopagina, Aggiungi voce sotto | `CornerDownRight` |
| Choose Pages for a menu | Aggiungi pagine | `ListPlus` |
| Copy a menu | Crea dal menu in {lingua} | `Copy` |
| Save | Salva lingue, Salva destinazione | `Save` |
| Edit settings | Modifica le lingue, Cambia destinazione, Cambia indirizzo | `Pencil` |
| Languages | Attiva le lingue, Imposta di nuovo le lingue | `Languages` |
| Turn off | Disattiva le lingue | `PowerOff` |
| Delete or remove | Elimina, Elimina pagina, Elimina menu, Togli | `Trash2` |
| Cancel or close | Annulla, Chiudi anteprima | `X` |
| Discard | Scarta | `Undo2` |
| Publish | Pubblica N modifiche | `CloudUpload` |
| Read from GitHub | Usa la versione di GitHub | `CloudDownload` |
| Keep | Tieni la mia versione | `Check` |
| Update | Aggiorna, Aggiorna da GitHub | `RefreshCw` |
| Retry | Riprova, Riprova la pubblicazione | `RotateCcw` |
| Destination | Controlla la destinazione | `Server` |
| Link and unlink | Collega, Collega pagina esistente / Scollega | `Link2` / `Unlink` |
| Move | Sposta su, Sposta giù | `ArrowUp`, `ArrowDown` |
| Level of a menu item | Porta al livello superiore, Metti sotto la voce precedente | `ArrowLeft`, `ArrowRight` |
| Move sections | Sposta quelle sezioni in {area} | `FolderInput` |
| Expand and collapse | Branches of Pages and menus, sections | `ChevronRight`, `ChevronDown` |
| Preview | Mostra anteprima / Torna alla pagina | `Eye` / `Undo2` |
| Device | Computer, Telefono | `Monitor`, `Smartphone` |
| Text | Grassetto, Corsivo, Titolo, Elenco, Collegamento | `Bold`, `Italic`, `Heading`, `List`, `Link` |
| Session and activation | Connetti / Crea il sito, Attiva Bro | `LogIn` / `Power` |

`Link` has the same name as the component of `react-router-dom`; where both are needed, the icon is imported as `LinkIcon`. Icon buttons without a `title` receive one. `<summary>` elements keep the marker of the browser: they are not buttons.

### Lines instead of boxes

Each block draws a line above itself; only the last of a group also draws one below. This gives one line between neighbors without knowing what follows.

```css
.card { padding-block:1.5rem; border-top:1px solid var(--color-border); }
.card:not(:has(+ .card)) { border-bottom:1px solid var(--color-border); }

/* The line belongs to the li, so that it also spans the buttons beside the item. */
.site-list > li { border-top:1px solid var(--color-border); }
.site-list:not(.site-list .site-list) { border-bottom:1px solid var(--color-border); }
```

- `card` loses its background, side borders, rounded corners, shadow, and bottom margin. It has no padding at the sides, so its content is aligned with the headings. `list-item` and `add-pages` follow the same rules.
- `site-list` loses its gap. `site-item` keeps a small padding at the sides, because its background becomes `--color-primary-soft` under the pointer or with the keyboard focus. Where the `li` itself is the `site-item`, the same rule applies.
- A `card` inside a `site-list` (the form of a new translation) draws no lines of its own: those of the list are enough.
- The line on the left of nested menu items stays: it shows the hierarchy.
- `site-list` inside a colored notice keeps its lines. With several groups of conflicts, the space between two lists keeps the groups apart.
- An empty `site-list` draws no line.
- Blocks of different kinds share a line as well: a `card` followed by a `site-list`, the language tabs and the block below them, and a list or `add-pages` at the end of a `card`.
- Redirects are a `site-list`, without `card`: each was alone in its `li` and would draw both lines.

### Preview: a choice of the User or the width of the window

```tsx
/** Same width as in App.css: from here the preview fits beside the editor. */
const sideBySide = '(min-width:1200px)'

const hasRoom = useMediaQuery(sideBySide)
/** Null until the User opens or closes the preview. */
const [choice, setChoice] = useState<boolean | null>(null)
const isPreviewOpen = choice ?? hasRoom
```

```mermaid
stateDiagram-v2
  [*] --> Automatic
  state Automatic {
    [*] --> Hidden: below 1200 px
    [*] --> Beside: from 1200 px
    Hidden --> Beside: window made wider
    Beside --> Hidden: window made narrower
  }
  Automatic --> Opened: Mostra anteprima
  Automatic --> Closed: Chiudi or Escape
  Opened --> Closed: Chiudi or Escape
  Closed --> Opened: Mostra anteprima
  note right of Opened: Below 1200 px it covers the editor, as today
```

- `useMediaQuery` is a small hook on `useSyncExternalStore` and `matchMedia`, so the state follows the window without copies of its width.
- `PageEditor` moves the focus, with `useMoveFocus`, only when the User presses **Mostra anteprima** or closes the preview: an automatic opening or another Page would otherwise take it from the editor.
- The choice lasts as long as `PageEditor` is mounted, so it also holds when the User moves from one Page to another through a translation. For this `ScreenErrorBoundary` receives the address as a property instead of a `key`, which would mount the editor again for every Page. It starts again after the list of Pages.

Alternative: open the preview once, when the editor appears. Making the window narrower would then cover the editor with a preview that the User never asked for.

### Tests

jsdom has no `matchMedia`. `src/test/openContentArea.tsx` provides one that answers "narrow" unless a test asks for "wide", so existing tests keep describing the narrow behavior. Appearance is checked in a browser, because jsdom does not apply it.

## Risks / Trade-offs

- [On wide windows every opened Page starts the preview, with its libraries and the sources of the Site] → Sources are downloaded once per version and session, and the libraries once. The editor does not wait for the preview, and a failure appears only in the panel.
- [Code of the Site runs without an explicit request] → It is code of the User's own repository, and the isolation required by `page-preview` does not change.
- [Color on many small buttons can be tiring] → Only main actions and the chosen device have the full green; all the others have a light color.
- [`publish-user-guide` also modifies "Dashboard unchanged"] → Its text mentions the link to the guide, this one the visual style. Both changes therefore contain the same complete text, so the order in which they are archived does not matter. The colors of the guide website are checked against the variables defined here, whichever change is completed second.
