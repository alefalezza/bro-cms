# Bro CMS Domain Context

## Purpose

Bro CMS lets managers of small and medium static websites edit Pages, Menus, and Redirects through a simple web application. GitHub remains source control, repository storage, and publication platform.

Static websites are rendered through [Astro](https://astro.build/)
framework using GitHub Actions, then published to GitHub Pages or to a hosting plan through FTP.

## MVP Scope

The MVP has three editorial capabilities:

- Page management.
- Menu management.
- Redirect management.

Astro sites remain standard projects that developers edit freely. Bro is opt-in: it can be activated on an existing Astro site and manages only the Pages stored in its own files. Activation, local Assets, and publication exist only to make Page and Menu management work end to end.

Activation and the section-based Page format are specified in `openspec/specs/site-activation` and `openspec/specs/astro-adapter`. Page editing, Menu editing, and publishing are specified in `openspec/specs/page-editing`, `menu-editing`, and `content-publishing`. The header, the footer, and the sections of a Site are specified in `openspec/specs/site-navigation`.

Without a session Bro shows its presentation, where User connects GitHub; connected Users find it at `#/about`. Its claims must stay true: a change that makes one false also corrects `src/components/HomePage.tsx`. It is specified in `openspec/specs/product-presentation`.

A Site can offer its Pages and Menus in several languages. This is an option that User turns on; without it nothing changes. It is specified in `openspec/specs/site-languages`.

## Architecture

Bro is permanently browser-only. It has no backend, proxy, third-party content store, or server-side session. GitHub APIs are called directly from the browser through the `@octokit/rest` SDK. Client secrets must never ship to browser code.

```text
React UI
  -> serializable CMS API
  -> dedicated Web Worker: application logic and domain rules
  -> ports: GitHub, Framework Profile, cache
  -> adapters: GitHub API, Astro, IndexedDB
```

React owns navigation, interaction state, rendering, feedback, and accessibility. It does not own domain validation, canonical JSON, branch behavior, GitHub calls, cache policy, or Framework Profile behavior.

The Worker owns application coordination, unpublished Page/Menu/Redirect changes, validation, and adapter orchestration. It exposes application-shaped functions with presentation-ready outcomes; it never exposes provider payloads to React.

Dedicated Workers cannot access Web Storage. A narrow main-thread credential bridge owns PAT storage in `localStorage`. It passes session material to the Worker only in memory. IndexedDB cache records must never contain tokens.

### Assistant

An optional assistant runs in the browser, with a provider that User chooses, such as Claude or Ollama. It is specified in `openspec/specs/ai-assistant` and built on the library `bro-ai-assistant`, which owns the providers, their keys, the consent, and the panel.

```text
SiteAssistant (React, main thread, loaded on demand)
  -> functions and data of `src/assistant/`
  -> port AssistantSite: read the open Site, save a draft, create a Page
  -> ContentArea: the same save and run as the editors
  -> Worker
```

The port is the limit of what the model can do: it has no token, CMS client, publication, or deletion. Every value written by the model is checked, shown to User, and applied only after a confirmation. The requests to the provider start from the main thread, because the library holds the key there; those to GitHub remain in the Worker.

### Installable Application

Bro and its guide are one progressive web app, specified in `openspec/specs/installable-application`. The offline copy contains only the public files of a publication: never the token, answers of GitHub, or contents of Sites. For this reason logout keeps it, and its name does not start with `bro_`.

### GitHub Authority And Cache

GitHub is authoritative for repository access, content, branches, and commits. Browser storage holds only unpublished work, not a local repository.

- Unpublished changes are stored in IndexedDB, keyed by repository, default branch, and file path. They contain no credential.
- Each change records the GitHub content it started from. If that file has since changed on GitHub, publishing is blocked until User keeps their version or takes the GitHub one. Changes to other files never block.
- Before publishing, Bro rereads the head of the default branch. It never forces a branch.
- Unpublished changes survive a rejected token. Logout deletes them after a warning.

## Terms

### User

Person who authenticates with GitHub and manages repositories permitted by GitHub. Bro adds no permission or collaboration model.

### GitHub Session

Authentication context for direct GitHub API access. First release uses manually supplied Fine-grained Personal Access Token restricted to selected repositories and minimum permissions. It requests Contents, Workflows, Actions, and Secrets write permissions; Secrets is needed only to save FTP credentials. Storage persists in `localStorage` until User signs out or GitHub rejects the token; temporary failures never remove it.

### Connected Repository And Site

A Connected Repository is a GitHub repository available to User. A Site is a valid Bro Contract in one Connected Repository. Bro reads and classifies a repository every time its page opens. An existing Astro project without Bro is adoptable.

### Production Branch

The default branch of the repository. Publish commits to it directly. Draft branches are not supported.

### Page

Website Page made of typed sections, stored in `bro/pages/<slug>.json`. The slug determines its address and can contain directories: `servizi/consulenza` is a subpage of `servizi`. The Page tree is calculated from these addresses, and a parent does not need to be a Page. `index` is the initial Page and has no subpages. A valid Site can contain zero Pages. A developer page at the same address always takes precedence.

### Section And Layout

`bro/sections.json` declares the section types offered to Users, their fields, and the layouts with their areas. Developers own this file and the Astro components that render sections and layouts. Bro generates editing forms from it but never changes it.

### Language And Translation Group

The optional `languages` property of `bro/config.json` names the default language and the others. Without it the Site has one language, which Bro does not know.

The first segment of a slug tells the language of a Page: with `en` among the others, `en` is the English home and `en/about` an English Page. Every other Page belongs to the default language and keeps its address. A Page cannot move to another language. `languageOf` in `site/bro/astro/languages.ts` is the only rule, shared by the CMS and the adapter.

Pages with the same `translationGroup` are translations of each other. A group has at most one Page for each language, and no Page owns it: deleting one leaves the others linked. Bro writes the identifier when User creates or links a translation. Without `languages`, groups are kept in the files and ignored.

### Menu

Named tree of items stored in `bro/navigation.json`. Each item links to a Page by slug or to another address. The structure of a menu is independent of the Page tree: a moved Page keeps its place in menus. The installed layout displays the menu named `main`.

A menu can have a `language`; without it, it belongs to the default one. Names are unique within a language. A language without a menu shows the one of the default language.

### Redirect

Old address that leads visitors to a Page, by slug, or to another address. Redirects are stored in `bro/redirects.json`. Bro creates one when the address of a published Page changes; Users can also manage them by hand. A page at the same address always takes precedence. The format and behavior are specified in `openspec/specs/redirect-management`.

### Image

File in `public/`. Uploads go to `public/images/` under an unused name and are published only when a changed Page uses them.

### Framework Profile

Adapter that turns Bro content into native framework pages during the build. Astro is the only profile, installed in `bro/astro/`. It preserves developer-authored native content.

### Preview

Page with its unpublished changes, rendered in the browser by the Site's own components. Components run in a separate Worker and the result is shown in an isolated frame: neither can read the GitHub token. The published Site is always built by GitHub Actions.

### Destination

Where GitHub Actions publishes a Site: GitHub Pages or an FTP server. It is part of `bro/config.json`; FTP credentials exist only as GitHub secrets. Changing it is a commit of its own, which does not include unpublished changes.

### Setup

Activation of Bro on an empty repository or an existing Astro project. It previews the files to add and never replaces existing ones.

### Assistant

Optional helper that answers User and proposes changes to unpublished content. It is not a User and has no permission of its own: a change confirmed by User is a change of User.

## Rules

- Browser performs semantic validation; GitHub remains authoritative for repository and merge acceptance.
- Every edit is saved in the browser at once. Incomplete values are accepted while editing but block Publish.
- Publish writes all unpublished changes in one commit.
- A Page moves together with its subpages, all or none.
- Pages whose drafts exchanged addresses are discarded together, so that no text is lost.
- When subpages are published on a Site with an earlier adapter, the same commit updates `bro/astro/`. Files changed by a developer need confirmation.
- Languages in use need the adapter that supports them: the commit that turns them on updates it, with the same confirmation.
- `src/layouts/BroPage.astro` is replaced only when it is exactly a layout released by Bro. A layout changed by a developer is never replaced.
- Changing languages is a commit of its own, which does not include unpublished changes. A language that still has Pages cannot be removed, but languages can always be turned off: no file is deleted and no address changes.
- Publish is blocked while the language settings are invalid or a translation group has two Pages of one language, because the build would fail.
- FTP deployments delete only files uploaded by an earlier deployment of Bro, and never store or show the credentials.
- Page creation asks for title, parent, and address, then opens the section editor.
- Page deletion requires named confirmation, removes the Page from menus, and keeps nested items and subpages.
- A change that Users see updates the guide in `doc/`, which is published with Bro. Its links must work on GitHub and on the website.
- Presentation components do not access GitHub providers, canonical JSON, Worker adapters, or browser credential storage directly. The exception is the panel of the assistant: `bro-ai-assistant` stores the key of the provider where User chooses, under names that start with `bro_`, which logout deletes.
- Tests target public Worker API, adapter ports, and observable UI behavior. Do not bind tests to component structure or provider internals.

## Deferred

- Automatic translation, warnings when an original changes after its translation, and moving a Page to another language.
- Site name and section labels for each language, and integration with the `i18n` option of Astro.
- Draft branches, collaboration, locks, and merging two versions of the same file.
- Deployment through SFTP and several destinations for one Site.
- Standalone Asset inventory/cleanup workspace.
- Relations and additional Framework Profiles.
