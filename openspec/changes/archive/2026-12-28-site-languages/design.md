# Design

## Context

- The address of a Page is its file name: `bro/pages/servizi/consulenza.json` is `/servizi/consulenza/`. Menus and redirects name Pages by slug, and moves, deletions, and discards already keep them correct.
- Activated Sites contain a route, `src/pages/[...broPage].astro`, and a layout, `src/layouts/BroPage.astro`. Bro never overwrites them; it can update only `bro/astro/`.
- The layouts installed so far contain `<html lang="it">` and `<BroMenu name="main" />`.
- `change-destination` already changes `bro/config.json` with a commit of its own, preserving unknown properties.

See `proposal.md` for motivation and `specs/` for the required behavior.

## Goals / Non-Goals

**Goals:**

- One rule, shared by the CMS and the adapter, that tells the language of a Page.
- No address changes when languages are turned on or off.
- Work on Sites already active, without a technician when their layout is the one installed by Bro.

**Non-Goals:**

- A general settings screen. Only languages need one today.

## Decisions

### The language is the first segment of the slug

```json
{
  "version": "1.0.0",
  "websiteName": "Esempio",
  "framework": "astro",
  "languages": { "default": "it", "others": ["en", "de"] }
}
```

| File | Language | Address |
| --- | --- | --- |
| `bro/pages/index.json` | `it`, home | `/` |
| `bro/pages/chi-siamo.json` | `it` | `/chi-siamo/` |
| `bro/pages/en.json` | `en`, home | `/en/` |
| `bro/pages/en/about.json` | `en` | `/en/about/` |
| `bro/pages/fr/bonjour.json` | `it`: `fr` is not among the others | `/fr/bonjour/` |

With a Pages prefix, the language follows it: `/bro/en/about/`.

```ts
// site/bro/astro/languages.ts, shared by the CMS and the adapter
export interface LanguageSettings { default: string; others: string[] }

/** Null when the Site has one language. Throws when the value is invalid. */
export function parseLanguages(value: unknown, path?: string): LanguageSettings | null

/** Undefined when the Site has one language: Bro does not know which. */
export function languageOf(slug: string, languages: LanguageSettings | null): string | undefined {
  if (!languages) return undefined
  const [first] = slug.split('/')
  return languages.others.includes(first) ? first : languages.default
}

/** Slug of the home of a language. */
export function homeSlug(language: string, languages: LanguageSettings): string {
  return language === languages.default ? 'index' : language
}

/** Name of a language in that language, such as "English". */
export function languageName(code: string): string
```

A slug already is a valid path, so the route, redirects, moves, conflicts, and preview need no new concept. This was verified by building a sample project with Astro 6.4.8 and 7, the route installed today, and the files above, with and without a base path: `/en/` and `/en/about/` are in the output.

A code has a language of two or three letters, then an optional script of four letters and an optional region of two, in lower case and separated by `-`: `en`, `pt-br`, `zh-hant`. It is therefore also a valid segment. HTML and `hreflang` ignore letter case.

Alternatives:

- *A `language` property in each Page*: the address and the property could disagree, and two languages would compete for the same slug.
- *A directory for every language, `bro/pages/it/`*: turning languages on would move every file and either change every address or need a new route.
- *Astro `i18n` routing*: requires editing a file written by developers.

### Translations share an identifier

```json
{ "title": "About us", "layout": "standard", "translationGroup": "3f0c9f4e-…", "areas": { "main": [] } }
```

Pages with the same `translationGroup` are translations of each other. The identifier survives moves without updating other files, and no language is the owner: deleting the original leaves the others linked. A group has at most one Page for each language.

```mermaid
classDiagram
  class LanguageSettings {
    default: string
    others: string[]
  }
  class Page {
    slug
    title
    translationGroup [0..1]
  }
  class TranslationGroup {
    identifier
  }
  class Menu {
    name
    language [0..1]
  }
  LanguageSettings "0..1" ..> "*" Page : first segment tells the language
  TranslationGroup "0..1" o-- "1..*" Page : at most one per language
  LanguageSettings "0..1" ..> "*" Menu : missing means default
  Menu "*" --> "*" Page : slug
```

Alternatives:

- *The slug of the original in each translation*: every move would rewrite other Pages, and deleting the original would break the group.
- *A `bro/translations.json` file*: one more file to keep in step, and conflicts between people who translate different Pages.

Developers can still create a group with two Pages of one language, and so can a Page moved to another language while languages are off. The view lists these conflicts with all their Pages, and "Scollega" is offered for each one, also from a refused change of settings when languages are off. Because settings are checked against GitHub too, the User publishes the unlinked Page before trying again.

The first translation of a Page also writes the identifier in the original, which becomes an unpublished change. The editor says so.

| Event | Effect on the group |
| --- | --- |
| Translation created | The original gets an identifier if it has none; the new Page has the same one |
| Existing Pages linked | One identifier for all the Pages of both groups; refused if two would have the same language |
| Page unlinked | The identifier is removed from that Page |
| Page moved | None |
| Page deleted | The other Pages stay linked |
| Any of these events leaves one Page alone in a group that it does not have on GitHub | That Page returns to its published identifier, or to none, so no change without effect is left to publish. This applies also when the User had unlinked it from published translations before linking it to others: the editor shows it linked again |
| A discard brings back a Page whose place in the group has been taken, for example by a new English translation created after deleting the first | The Page brought back keeps its published link and the other one is unlinked. The confirmation names it |
| Change of the original discarded while the translation is pending | The original has no identifier: the Pages are no longer linked. The confirmation says so |
| Page saved from a view opened earlier | The latest identifier is kept, also when another tab has written it: `save-page` never changes it |

```ts
export type ContentAction =
  // …existing actions; `language` is checked against the slug
  | { type: 'create-page'; title: string; slug: string; language?: string }
  /** Copies the content of `source` and links the two Pages. */
  | { type: 'create-translation'; source: string; title: string; slug: string; language: string }
  | { type: 'link-translation'; slug: string; other: string }
  | { type: 'unlink-translation'; slug: string }
  /** Null turns languages off. Commits at once, without the drafts. */
  | { type: 'change-languages'; languages: LanguageSettings | null; replaceAdapter?: boolean }
```

All of them except `change-languages` reread the drafts of other tabs first and save in one transaction, like `move-page`.

```mermaid
sequenceDiagram
  actor User
  participant E as Page editor (it)
  participant W as Content workspace
  participant G as GitHub
  User->>E: "Crea traduzione" in English
  E->>E: propose the address from the title, below the translated parent
  User->>E: title "About us"
  E->>W: create-translation(chi-siamo, en/about-us, en)
  W->>W: check that slug, language, and group are free
  W->>W: write the group in chi-siamo, if missing
  W->>W: write en/about-us with the content of chi-siamo
  W-->>E: view with both changes
  E-->>User: editor of the English Page
  User->>W: publish
  W->>G: one commit with both Pages
```

The proposed parent is the translation of the original's parent, when it exists: `servizi/consulenza` becomes `en/services/…` if `servizi` is linked to `en/services`; otherwise the first level of the language. The translation of a home is the home of the language, whose address cannot be chosen.

### Settings are a commit of their own

Like the destination, languages describe the Site and not its text. As a draft of `bro/config.json`, they would conflict with every change of destination, and an unpublished language would make the meaning of a Page different in each browser. The commit has no visible effect until a Page has a translation.

```mermaid
flowchart TD
  S[User saves languages] --> R[Reread GitHub]
  R --> V{Codes valid, default not among the others, at least one other?}
  V -->|no| X[Refuse beside the form]
  V -->|yes| K{Does a removed language still have Pages, on GitHub or in drafts?}
  K -->|yes| X2[Refuse, with their number]
  K -->|no| D{Would a group have two Pages of one language?}
  D -->|yes| X3[Refuse, name the Pages, and offer to unlink them]
  D -->|no| M{Would two menus of one language have the same name?}
  M -->|yes| X5[Refuse and name the menu]
  M -->|no| I{Would the new adapter reject a file that the installed one ignores?}
  I -->|yes| X4[Refuse and name the file]
  I -->|no| A{Is an outdated adapter file changed by a developer?}
  A -->|yes, not confirmed| Q[Ask for confirmation]
  A -->|no, or confirmed| C[One commit: configuration, adapter files that languages need, unchanged Bro layout]
  Q -->|confirmed| C
```

Pages, groups, menus, and files are checked twice: as they are on GitHub, because the commit does not include drafts and the build must succeed, and with the drafts applied, because they will be published later.

Turning languages off skips the checks on Pages, adapter, and layout: it only removes the property. Every file stays, so turning them on again with the same languages restores everything. This is why removal of one language is refused while it has Pages, but turning the function off is not: without `languages`, groups are ignored, while with one language less its Pages would become second Pages of the default language in their groups.

| Change | Result |
| --- | --- |
| Turn on `it` + `en` with Pages already below `/en/` | They become English Pages at the same address; the form says how many before saving |
| Add `de` | No visible change until a German Page exists |
| Remove `en`, which has Pages | Refused: the User deletes and publishes them first |
| Remove `en`, which has only menus | Accepted; its menus stay, are listed as "Lingua non attiva", and can be deleted |
| Change the default from `it` to `fr`, not in use | Accepted: Pages without a language segment are now French. It corrects a wrong choice; addresses do not change |
| Change the default from `it` to `en`, which has Pages | Refused, because `en` leaves the others |
| Remove `en`, keep its menu `main`, and later make `en` the default | Refused: the menu without a language and the one with `en` would both be the English `main`. The User deletes one first |
| Turn off | English Pages stay online at `/en/…` as ordinary Pages, without links between translations; the confirmation says so |

An invalid `languages` value, left by a developer, does not hide the Site: like invalid deployment settings, content stays editable as if there were one language, the section explains the problem, and new settings can be saved. Publishing is refused, because the build would fail.

```ts
export interface ContentView {
  // …
  languages: LanguageSettings | null | 'invalid'
  /** `outdated` when saving the languages will update the layout of Bro Pages; `custom` when a developer must do it. */
  languageLayout: 'ready' | 'outdated' | 'custom'
  /** The layout of Bro Pages wraps one of the project, which only a developer can change. */
  hasSiteLayout: boolean
  /** Adapter files that saving the languages will update, shown in the form before saving. */
  languageAdapterUpdates: AdapterUpdate[]
  /** Slugs of the Pages in each group with two Pages of one language. */
  translationConflicts: string[][]
}
export interface PageView {
  // …
  language?: string
  /** Slug of the translation in each other language; null when it is missing. */
  translations: Record<string, string | null>
}
export interface ContentChange {
  // …
  /** Shown beside the change in Publishing. */
  language?: string
  /** Titles of the Pages that a discard would unlink, named in its confirmation. */
  unlinkedPages: string[]
}
```

### Menus have a language

```json
[
  { "name": "main", "pageTree": [{ "label": "Chi siamo", "slug": "chi-siamo", "children": [] }] },
  { "name": "main", "language": "en", "pageTree": [{ "label": "About us", "slug": "en/about", "children": [] }] }
]
```

A menu without `language` belongs to the default one, so existing files are already valid. Name and language together are unique. With languages on, a menu without `language` and one with the code of the default language belong to the same language. With languages off, the stored values are compared, so the file stays valid.

While languages are off, the Site shows only menus without a language. The others stay in the file, and the menu screen lists them after the rest as "Lingua non attiva", with the name of the language and only the possibility of deleting them. This is the one trace of languages in a Site that turned them off, and it prevents the User from confusing two menus named `main`.

Everything that looks for a menu by its name has to use the language too. `restoreMenuItems`, which brings items back when the deletion of a Page is discarded, compares only names today: it would put the items of the Italian `main` in the English one.

`BroMenu` keeps its `name` property and finds the language from `Astro.url`, so a layout written before this change, or a developer page at `/en/listino/`, shows the right menu without being edited. It removes the base path, the Pages prefix when present, and the `.html` ending that `build.format: 'file'` adds. An optional `language` property overrides it. If the language has no menu with that name, the one of the default language is shown: visitors never lose navigation.

"Crea dal menu in italiano" copies the structure. An item that opens a Page with a translation opens the translation; its label becomes the title of the translation when it was equal to the title of the original, and otherwise stays to be translated by the User. Other items are copied as they are.

```ts
/** `translate` returns the translation of a Page, or null. */
export function translateMenu(menu: Menu, language: string, titleOf: (slug: string) => string,
  translate: (slug: string) => { slug: string; title: string } | null): Menu
```

### What visitors and search engines receive

```ts
export interface BroPage extends PageDocument {
  slug: string
  /** Undefined when the Site has one language. */
  language?: string
  isHome: boolean
}
export interface BroTranslation { language: string; name: string; href: string; isCurrent: boolean }

/** Includes the page itself, in the order of the settings; empty without translations. */
export function getBroTranslations(page: BroPage): BroTranslation[]
/** Home of the page's language, or of the Site when that language has no home. */
export function getBroHome(page: BroPage): string
export function getBroMenu(name: string, language?: string): BroMenuItem[]
```

New files in `bro/astro/`:

- `languages.ts`: the rules shown above.
- `BroLanguages.astro`: links to the translations of a page, for the body. Each link has `lang` and `hreflang`, and the current one `aria-current`. It renders nothing without translations.
- `BroAlternates.astro`: `<link rel="alternate" hreflang>` for the head, with `x-default` for the default language when it is among the translations. These links need complete addresses, so it renders nothing when Astro has no `site`; the workflows of Bro set it.

```astro
---
const { page } = Astro.props as { page: BroPage }
---
<html lang={page.language ?? 'it'}>
  <head>
    <title>{page.isHome ? websiteName : `${page.title} | ${websiteName}`}</title>
    <BroAlternates page={page} />
  </head>
  <body>
    <header>
      <a class="site-name" href={getBroHome(page)}>{websiteName}</a>
      <nav aria-label="Principale"><BroMenu name="main" /></nav>
      <BroLanguages page={page} />
    </header>
```

The layout that wraps one of the project cannot change its `<html>` or head. It puts `BroLanguages` and the content inside `<div lang={page.language}>`, only when the page has a language, so that assistive technologies and browsers know it. The links for search engines and the home link of the project's layout stay with the technician, and the settings say so. The plain layout has no Site name, so it has no home link.

### Sites already active

The adapter is updated by the commit that turns languages on. The current rule updates every file that differs from the latest version, but only when the Site has subpages. With new versions, it would also update Sites whose subpages already work. The rule becomes: a function in use names the files that it needs and the first version of each that supports it. If one of them is older or missing, all the files named by that function are updated. `content.ts`, `contract.ts`, and `languages.ts` are always together, because they import each other; `BroMenu.astro` is named only by languages, so a first subpage never touches it.

```ts
/** First version, by position in `adapterVersions`, that supports each function. */
const requiredVersions = {
  // Without `languages.ts`, whose absence is not a reason to update: it only accompanies a new `content.ts`.
  subpages: { 'bro/astro/content.ts': 1, 'bro/astro/contract.ts': 1 },
  languages: { 'bro/astro/content.ts': 2, 'bro/astro/contract.ts': 2, 'bro/astro/BroMenu.astro': 1, 'bro/astro/languages.ts': 0, /* … */ },
}
```

A file with an unknown hash was changed by a developer. As today, but separately for each function: it needs a confirmation the first time that the function is used; once the content on GitHub uses the function, the file is expected to support it and is left alone, unless `content.ts` is a released version that is too old.

An update can now add a file, `languages.ts`, that the Site does not have. The preview resolves imports only among the files in the repository, and after a commit the workspace records only the hashes of updated files. Both must include the added files, or the preview of a first subpage would fail also in a Site with one language.

A published Site can have `languages` and an old adapter when a developer edits the configuration. In that case the next publication updates it, as for subpages.

`src/layouts/BroPage.astro` is replaced only when it is exactly a layout released by Bro, recognized by its hash. For the wrapping layout, the path of the project's layout is replaced by its placeholder before calculating the hash, and restored in the new version. A changed layout is never replaced, not even with a confirmation: it can contain the design of the whole Site. An unchanged one stays too when the adapter kept by the update, because a developer wrote it, may lack what the new layout imports; the settings then treat it as changed. The settings show the lines that a technician has to add, and Pages still work without them.

Alternatives:

- *Never replace a layout*: every Site created by Bro would need a technician for one line, and its English pages would be declared Italian.
- *Rewrite the changed layout*: Bro cannot know what a developer intended.

### Interface

- The sidebar becomes Pagine, Menu, Redirect, **Lingue**, Pubblicazione.
- **Lingue**, when off, explains what languages are for and offers **Attiva le lingue**. The form asks for **Lingua predefinita** and **Altre lingue**, chosen from a list with their Italian names or by code. It shows an example of the resulting addresses, how many existing Pages would belong to each language, and the files that the commit updates. When on, it also offers **Disattiva le lingue**.
- **Pagine** has one tab for each language, and shows the tree of that language without its segment. The home comes first and the other Pages are beside it, not below it. A Page names its missing translations. The chosen language is part of the address of the screen, as `?lingua=en`, so that it survives a reload.
- The Page editor has a **Traduzioni** card: for each language a link to the translation, or **Crea traduzione** and **Collega pagina esistente**; for a linked Page, **Scollega**.
- **Sotto**, in the address fields, offers only Pages of the same language. The home of a language other than the default has no address fields.
- **Menu** has the same tabs. A language without a menu offers **Crea dal menu in …** and **Crea vuoto**.
- **Pubblicazione** shows the language beside Pages.
- None of this is shown when languages are off, except the **Lingue** section and the menus that belong to a language.

## Risks / Trade-offs

- [A new translation contains the text of the original until it is translated, and every publication includes all drafts] → The editor states it after creation, and Publishing lists the new Page with its language.
- [An address such as `/en/` of a Site that uses `en` for something else becomes English] → The form says how many Pages are concerned before saving; turning languages off restores the previous meaning.
- [Links inside the text of a translation still lead to the original language] → Out of scope; the editor suggests checking them.
- [A developer copies a Page file with its group] → Both Pages are marked, publishing is unavailable, and the build stops with the names of the files.
- [The name of a language comes from the runtime that builds the Site] → `Intl.DisplayNames` returns the code when it does not know the name. Verified with Node: `it`, `en`, `pt-br`, `zh-hant`.
- [Sites that use the `i18n` option of Astro may treat `/en/` in their own way] → Not supported by Bro, but harmless in a sample project: see the results below.
- [Turning languages on changes the layout of new Sites with one language] → `BroLanguages` and `BroAlternates` render nothing, and `lang` stays `it`.

## Sample Builds

A project with a home, a translated Page, and a menu in two languages, a Page without translations, and a developer page at `/en/listino/` was built with Astro 5.18.2, 6.4.8, and 7.5.3 and the route installed today. Each version was built with and without the base path `/demo`, with and without the prefix `info`, and with `build.format` set to `directory` and to `file`.

| Case | Result, equal in the three versions |
| --- | --- |
| Eight combinations of base path, prefix, and format | Addresses, `lang`, menu, home link, `hreflang`, and `x-default` are correct, also for the developer page |
| Layout that wraps one of the project | The content declares its language and contains the links |
| No `languages` in the configuration | `lang="it"`, the menu without a language, and no language link |
| `languages` or a group that is not valid (Astro 7) | The build stops and names the files |
| Astro `i18n` with the default routing | Same output as without it |
| Astro `i18n` with `prefixDefaultLocale: true` | Same output with Astro 6 and 7. Astro 5 refuses to build, because it requires a file `src/pages/index.*` that the Bro route replaces |

With `build.format: 'file'` the files are `en/about.html` while links stay `/en/about/`, as for every Page before this change.

## Migration Plan

Nothing changes in a Site until the User turns languages on. To go back, the User turns them off: the adapter and layout stay updated and produce the same pages as before.
