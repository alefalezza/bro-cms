# Design

## Context

Motivation and scope are in `proposal.md`, behavior in `specs/`. What shapes the approach:

- `ContentArea` owns the open Site: its `ContentSession` offers `view` (everything the screens show), `unsaved` (edits that the Worker has not confirmed yet), `save` (while typing), `run` (other actions), and `isLocked`. Screens never write in any other way.
- Domain functions such as `findPageProblems` and `findFieldProblems` are pure and already used by the screens.
- `bro-ai-assistant` offers the panel, providers, keys, consent, the conversation with the model, and the confirmation of changes. The app gives it instructions, data, documents, and functions. Reading and changing functions have different types: a changing one can only *prepare* a change.
- The GitHub token is in `localStorage`, in the same page as the assistant. The library sends only what functions and data return.
- Logout deletes everything that starts with `bro_`. A rejected token deletes it only from `localStorage`: the session storage is left, although `github-authentication` already requires both.

## Goals / Non-Goals

**Goals:**

- One path for changes: those of the assistant and those typed end in the same `save` and `run`.
- Bro without the assistant runs and downloads for its screens the same code as today.
- What the model can do is visible in one file.

**Non-Goals:**

- Changes to the library, except for defects found here, which are corrected in its repository.
- An interface of Bro's own in place of the panel of the library.
- Protection from code that already runs in the page: it could read the GitHub token today, and the key tomorrow.

## Decisions

### Components

```mermaid
flowchart LR
  subgraph Always loaded
    Nav[SiteNav: button] --> Area[ContentArea]
    Area --> Session[ContentSession]
    App[App: logout] --> End[sessionEnd.ts]
  end
  subgraph Loaded when the panel opens
    Panel[SiteAssistant.tsx] --> Lib[bro-ai-assistant]
    Lib --> Fn[functions.ts]
    Lib --> Data[siteData.ts]
    Lib --> Guide[doc/*.md]
    Panel --> Settings[settings.ts]
  end
  Area -- lazy --> Panel
  Fn --> Site[AssistantSite]
  Data --> Site
  Site --> Session
  Session --> Worker[CMS Worker]
  Settings --> End
  Lib -- key and accepted contents --> Provider[(Provider or local program)]
  Worker -- token --> GitHub[(GitHub)]
```

| File in `src/assistant/` | Content |
|---|---|
| `SiteAssistant.tsx` | Creates the assistant of a Site, and shows the panel with its texts |
| `settings.ts` | The only `createSettings`, with prefix `bro_`, and its reset at the end of the session |
| `assistantSite.ts` | The port to the open Site, and its implementation. Small and always loaded, because `ContentArea` uses it |
| `functions.ts` | Everything that the model can read and propose |
| `fieldValues.ts` | Checks on the values of the fields, their merge into a section, and their description in words |
| `guide.ts` | The chapters of the guide, as documents |
| `siteData.ts` | Data sent with each question |
| `textChecks.ts` | Checks on formatted texts and images |
| `instructions.ts` | Instructions for the model, complete and compact |
| `sessionEnd.ts` | Small and always loaded: tells the loaded assistant that the session has ended |

`settings.ts` is one for the application, so that the User connects a provider once for all Sites. The assistant is one for each visit to a Site: the conversation ends with it. Closing the panel unmounts it, which stops the answer, but `ContentArea` keeps the assistant, and so the conversation.

### The assistant works in the page, through a narrow port

The assistant uses the same session as the screens and does not know the Worker. It receives only this:

```ts
/** What the assistant can use of the open Site. It has neither the token nor the CMS client. */
export interface AssistantSite {
  /** Latest state, unsaved edits included: read again at each use. */
  read(): Pick<ContentView, 'definition' | 'pages' | 'menus' | 'languages' | 'pagesPrefix' | 'images' | 'developerPages'>
  /** Document as the editor shows it; null when it is missing or cannot be read. */
  readDocument(slug: string): PageDocument | null
  /** For example `pages/servizi`. */
  openScreen(): string
  isLocked(): boolean
  /** False when the browser has not saved the draft: the screen shows it and offers a retry. */
  saveDocument(slug: string, document: PageDocument): Promise<boolean>
  createPage(page: { title: string; slug: string; language?: string }): Promise<void>
}
```

`createAssistantSite` implements it on the `save` and `run` of `ContentArea`. Two details matter:

- **Fresh state.** The model can call several functions in one step, before React has drawn the result of the first. `ContentArea` therefore writes `view`, `unsaved`, and the number of locks also in a ref, in the same functions that update the state, and the port reads only the ref. The open screen is there too: the assistant lives for the whole visit, so values taken from the first drawing would become old.
- **Outcome of a save.** `save` returns nothing today. It will return a promise of whether the draft was saved, which never rejects, so that the editors can keep ignoring it. The failure stays visible in the page with its retry, as for typed text.

*Alternative considered:* functions in the Worker. It would need new commands, and the Worker does not know the edits that are not saved yet.

### Functions

| Function | Kind | Input | Notes |
|---|---|---|---|
| `read_page` | read | `slug`, optional `section` | Title, layout, areas, sections with their `id`, and the field definitions of the section types used. When the result would exceed the limit of the library, it contains only the first words of each section and says to read them one at a time |
| `read_section_types` | read | – | Types, fields, options, layouts, and areas of the Site |
| `read_menus` | read | – | Labels, destinations, languages |
| `read_images` | read | optional `search` | Addresses of the images of the Site, at most 200 |
| `edit_page_title` | change | `slug`, `title` | |
| `edit_section` | change | `slug`, `section`, `values` | Only the given fields. An empty value removes the field, as in the editor |
| `add_section` | change | `slug`, `area`, `type`, `values`, optional `after` | Without `after`, at the end of the area |
| `create_page` | change | `title`, `slug` | Same checks as the form: `isValidSlug` and free address. The language comes from the address, so the two cannot disagree |

The guide goes through the `knowledge` option of the library, which adds `read_document`. The files of `doc/` are imported as text together with the code of the assistant, 45 KB before compression, so that the guide is written once. The title of each document is the first heading of its file: the library needs it before the model asks for the text.

```ts
const chapters = import.meta.glob<string>('../../doc/[0-9]*.md', { query: '?raw', import: 'default', eager: true })
```

Lists inside a section are replaced whole, and shown in the confirmation with the labels of their fields, not as JSON. The editor preserves the properties of an item that Bro does not know; a replaced list could not, because nothing says which new item corresponds to which old one. A list with such properties is therefore refused, with a reason that sends the User to the editor.

*Why no delete, move, and reorder:* a wrong text is seen in the comparison and corrected in the editor. The effects of a move or of a deletion, on menus, redirects, translations, and subpages, do not fit in a comparison of values. *Why no menus:* `save-menus` replaces the whole list, with the same difficulty. Both can be added later without changing what is here.

### Preparing and applying a change

```ts
prepare({ slug, section: id, values }) {
  const shown = requireSection(site, slug, id)          // FunctionError when it is missing
  refuseUnsafe(shown, values, site.read())              // unknown fields, wrong values, texts, images
  const next = mergeValues(shown.section, values)       // other properties preserved
  return {
    title: `Modifica «${shown.type.label}» in «${shown.document.title}»`,
    values: compare(shown.type.fields, shown.section, next),
    async apply() {
      if (site.isLocked()) throw new FunctionError('Bro is busy with another action. Nothing was changed.')
      const now = requireSection(site, slug, id)
      // Only the fields shown must be the same: other edits of the page are kept.
      if (!sameValues(now.section, shown.section, Object.keys(values))) throw new OutdatedError('The section has changed.')
      await site.saveDocument(slug, replaceSection(now.document, id, mergeValues(now.section, values)))
    },
  }
}
```

```mermaid
sequenceDiagram
  actor U as User
  participant P as Panel
  participant L as Library
  participant F as Functions
  participant C as ContentArea
  participant W as Worker
  participant M as Provider
  U->>P: question
  opt first time for this provider
    P->>U: what is sent, and to whom
    U->>P: consent
  end
  L->>F: data of the Site
  L->>M: instructions, data, question
  M-->>L: read_page
  L->>F: run
  F-->>L: document as in the editor
  L->>M: result
  M-->>L: edit_section
  L->>F: prepare
  alt field, value, image, or text not accepted
    F-->>L: FunctionError
    L->>M: reason
  else
    F-->>L: values before and after
    L->>U: confirmation
    alt refused
      U->>L: Rifiuta
      L->>M: refused
    else confirmed
      U->>L: Conferma
      L->>F: apply
      alt busy, or shown fields changed
        F-->>L: FunctionError or OutdatedError
        L->>M: not applied
      else
        F->>C: saveDocument
        C->>W: save-page
        W-->>C: new view
        Note over C: editor, preview, and list of changes are updated
        L->>M: applied
      end
    end
  end
  M-->>P: answer
```

`saveDocument` sends `save-page` with the `base` that the editor would use: that of the edit in progress, or else `source` of the view. A change on GitHub in the meantime therefore becomes a conflict, as for typed text. The visual editor already replaces its text when the value changes from outside.

`apply` waits for the outcome. When the browser does not save, the edit remains in the page as "Modifiche non salvate", and the model is told that it is not saved. The panel of the library shows a failed change only as "non riuscito", without the reason, which goes to the model: it can explain it in its answer.

### Values that the assistant cannot write

Only the fields given by the model are checked, and without exceptions for problems that were already there: `findFieldProblems` tells the place and the kind of a problem, not whether its value is the old one. A list with an invalid link can be replaced only by one without it. The only problem accepted is `required`. In addition, `textChecks.ts`:

- reads formatted texts with `site/bro/astro/vendor/marked.js`, the same parser as the Sites, and visits all the tokens;
- refuses a text with tokens of type `html`, except `<br>`, **both in the new and in the old version**. Allowing the elements already present would not be safe: `marked` reads `<script>old()</script>` as two tokens with a text between them, so a new script would have the same elements as the old one;
- checks the addresses of links and images, also those written as references, which `marked` resolves. An address that hides its scheme with entities, such as `java&#115;cript:`, stays as written and is refused, because only known beginnings are accepted. Links are accepted if a `link` field would accept them, images if they are in the Site, and both if the old text had the same address;
- accepts in `image` fields only the images of the Site, or an address already in that field.

*Why:* `marked` keeps HTML as it is written, so a text could bring a script to the visitors. The User would see it in the confirmation, but not everyone would recognize it. The visual editor already treats such texts in the same way: they are edited by hand, in Markdown. The links are checked by passing a `link` field to `findFieldProblems`, because changing `contract.ts` would change the adapter of every Site.

### Data and consent

`siteData.ts` returns the Pages, with the `slug` that the functions use, the languages, and the open screen: at most 300 Pages, or 50 with the compact size meant for local models. Beyond the maximum come first the open Page and those with changes, and the data say how many are left out. `dataDescription` names also what the functions can read, because the consent covers it: titles and addresses of the Pages, and the texts, menus, and names of the images that the model reads, also not published yet.

The library asks for consent again if the description or the recipient changes. The consent is not tied to one Site: the text says "del sito aperto".

### Instructions

They say who the User is, which functions exist, where the User does what the assistant cannot do, to read the guide before explaining Bro, to tell what comes from the guide from general advice, not to invent facts about the business (prices, addresses, names) but to ask, and to propose small changes. A compact version is for local models.

### Key and "Esci"

All the places of the library are offered: memory, tab, device with a PIN, device. The GitHub token is already on the device, so excluding some would protect little, and the choice is explicit.

The panel of the library calls its command "Esci", as Bro calls its logout, which also deletes the drafts. Bro replaces the texts `logOut`, `keyPlaceNote`, and `lockedNote` with "Esci dall’assistente".

### End of the session

```mermaid
stateDiagram-v2
  [*] --> Absent
  Absent --> Open: button, code loaded
  Open --> Closed: close, the answer stops
  Closed --> Open: button, same conversation
  Open --> Absent: another Site, provider kept
  Closed --> Absent: another Site, provider kept
  Open --> Ended: logout or token rejected
  Closed --> Ended: logout or token rejected
  Absent --> Ended: logout or token rejected
  Ended --> [*]: key, choices, consents, conversation deleted
```

Deleting the storage is not enough, because the library can hold the key in memory. `settings.ts` registers itself in `sessionEnd.ts`, which `App` calls where it already clears the Worker, when the token disappears:

```ts
// sessionEnd.ts
let reset: (() => void) | null = null
/** Called by the assistant when it is loaded. */
export const onSessionEnd = (callback: () => void) => { reset = callback }
export const endAssistantSession = () => reset?.()
```

When the assistant was never loaded, the deletion of the `bro_` names is sufficient. `expireSession` will also clear the session storage, as the current specification requires, and will keep the drafts.

The session storage belongs to one tab, so a logout cannot reach that of another. Bro will therefore delete the `bro_` names from it whenever it runs without a token, also at the start. A tab left open after a logout elsewhere keeps working until it is reloaded, as today with the GitHub token; its assistant no longer does, because the choice of the provider was in the storage that all tabs share.

If the import of the code is still in progress at logout, no Site is open any more and the storage is already empty.

### Layout

The button is in the navigation of the Site, below "Pubblicazione". The panel is an `<aside>` rendered by `ContentArea` outside the routes, with an error boundary of its own.

| Width of the window | Panel | Preview |
|---|---|---|
| From 1600 px | Column of 26rem at the right | Beside the editor, as today |
| 1200–1599 px | The same column | Opening one closes the other |
| Below 1200 px | Whole window, like the preview | Opening one closes the other |

`ContentArea` keeps whether the panel is open, and `PageEditor` uses it to decide whether there is room and to close it. Below 1200 px the panel uses the technique of the preview: the rest of the page has `visibility: hidden`, so the keyboard cannot reach it. There, the button of the assistant cannot be reached while the preview covers the page, which is closed first. Since the two are never open together, closing the panel always finds its button visible.

*Alternative considered:* a panel over the content. From 768 to 1599 px it would hide half of the editor, or the button that opens the preview.

The library puts its style in a layer, so the variables `--bro-assistant-*` and a few rules in `App.css` give it the colors, fields, and buttons of Bro. Its buttons have no icons, and nothing distinguishes those that delete, so Bro can give them neither icons nor the red color. These are the only two exceptions to `visual-style`, written in its specification.

*Alternative considered:* a panel of Bro's own on the engine of the library. It would respect both rules, at the price of writing and checking again keys, PIN, consent, and accessibility.

### What is left out, and why

- **Access with an OpenRouter account.** On return, the address has `?code=` before `#`, so Bro would open on the list of Sites and would have to go back to the right one. The library has not been tried yet with the real service. The key can be typed.
- **Web search.** It brings the texts of strangers next to those of the Site.
- **Content Security Policy.** It would limit where a stolen key or token can go, and it is worth having regardless of the assistant. But the preview is a `srcdoc` frame, which inherits the policy of the page: a strict one would block fonts, images, and scripts that Sites load from elsewhere. It needs a change of its own.

## Risks / Trade-offs

- [The model obeys an order hidden in a text] → no change without confirmation, no function with effects outside the drafts, no web search. What it has read can only go to the provider, which the User has accepted.
- [The User confirms without reading] → everything stays a draft, visible in the list of changes before publishing. The confirmation shows whole texts.
- [A confirmed change cannot be undone alone] → the visual editor starts again when the text changes from outside, so its undo does not reach back. The User can ask the assistant to put the text back, or discard all the changes of the Page. The guide says so.
- [Invented facts in the texts] → instructions, a note in the guide, and the comparison before confirming.
- [Costs for the User] → no request without a question, a limit on steps and length, and the advice to set a spending limit.
- [Other pages of the same origin read the key] → on `name.github.io` all the projects of an owner share the storage. It is already true for the token. The panel explains it next to each place.
- [310 KB more in the offline copy of everyone] → excluding the files would break the assistant of an open version after an update, which `installable-application` forbids. They are downloaded in the background and not run.
- [The library is new and not yet tried with real models] → exact version, and a trial with at least two real providers before the release of Bro.
- [Local models follow functions badly] → compact data and instructions. Wrong input is refused with a reason, and changes nothing.

## Migration Plan

1. Publish `bro-ai-assistant` on npm. Until then Bro is developed on a local branch with `file:../bro-ai-assistant`, which must not reach `master`: the workflow of GitHub could not install it.
2. Release Bro with the assistant. There are no data to migrate.
3. To go back, publish the previous version. What remains in the browser starts with `bro_` and is deleted at logout.
