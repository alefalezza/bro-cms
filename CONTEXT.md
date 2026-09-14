# Bro CMS Domain Context

## Purpose

Bro CMS lets managers of small and medium static websites edit Pages and Menus through a simple web application. GitHub remains source control, repository storage, and publication platform.

Static websites are rendered through [Astro](https://astro.build/)
framework using GitHub Actions, then published to GitHub Pages and eventually to other hosting providers.

## MVP Scope

The MVP has two editorial capabilities:

- Page management.
- Menu management.

Repository setup, template discovery, local Assets, draft branches, and Astro publication exist only to make those capabilities work end to end.

Next iteration will include:

- Internationalization.
- Redirects.

## Architecture

Bro is permanently browser-only. It has no backend, proxy, third-party content store, or server-side session. GitHub APIs are called directly from the browser. Client secrets must never ship to browser code.

```text
React UI
  -> serializable CMS API
  -> dedicated Web Worker: application logic and domain rules
  -> ports: GitHub, Framework Profile, cache
  -> adapters: GitHub API, Astro, IndexedDB
```

React owns navigation, interaction state, rendering, feedback, and accessibility. It does not own domain validation, canonical JSON, branch behavior, GitHub calls, cache policy, or Framework Profile behavior.

The Worker owns application coordination, selected-branch state, pending Page/Menu changes, validation, and adapter orchestration. It exposes application-shaped functions with presentation-ready outcomes; it never exposes provider payloads or canonical JSON strings to React.

Dedicated Workers cannot access Web Storage. A narrow main-thread credential bridge owns PAT storage in `sessionStorage` or, after explicit consent, `localStorage`. It passes session material to the Worker only in memory. IndexedDB cache records must never contain tokens.

### GitHub Authority And Cache

GitHub is authoritative for repository access, content, branches, commits, and merges. Browser cache exists to reduce repeated API calls, not to create a local repository.

- Cached snapshots are keyed by authenticated login, repository, branch, and GitHub head SHA.
- Pending Page/Menu changes are temporary revision-bound overlays in browser persistence, keyed by authenticated login, repository, branch, and source SHA.
- Before initialization, Save, merge, or Publish, Bro re-reads relevant GitHub branch head. A stale overlay cannot overwrite GitHub state.
- A stale overlay remains blocked until User explicitly discards it or reviews and reapplies it after refresh.
- Bro does not create offline commits, background synchronization, or cache-to-GitHub writes.
- Worker checks current-session repository authorization before exposing cache. Logout clears authenticated Worker state and cached workspace access.

## Terms

### User

Person who authenticates with GitHub and manages repositories permitted by GitHub. Bro adds no permission or collaboration model.

### GitHub Session

Authentication context for direct GitHub API access. First release uses manually supplied Fine-grained Personal Access Token restricted to selected repositories and minimum permissions. Storage persists in `localStorage` until User explicitly signs out of Bro CMS.

### Connected Repository And Site

A Connected Repository is a GitHub repository available to User. A Site is a valid Bro Contract in one Connected Repository. Bro validates a repository every time User selects it.

### Production Branch

The branch configured by `productionBranch` in `bro/config.json`; default is `main`. It receives direct Publish commits and is the target for draft-branch Publish merges. UI always displays configured branch name.

### Draft Branch

Any selected non-production Git branch containing a valid Site. The Branches screen represents every repository branch once and labels valid non-production branches as drafts; Bro never assumes it owns or may delete a branch. Save draft creates a new `bro/draft/` branch when invoked from production without a supplied branch name.

### Page

Website Page with stable `pageId`. `bro/pages.json` stores Page catalog metadata. `bro/content/<pageId>.json` stores canonical values. A valid Site can contain zero Pages, so initialization leads to an empty Page list. Page deletion is staged locally and takes effect in GitHub on next successful Save or Publish.

### Language And Translation Group

Future-ready contract metadata for multilingual Sites. A Page may carry configured `language` and stable `translationGroupId`; translated Pages remain autonomous Pages. MVP preserves these values when it rewrites Page records but exposes no localization UI, validation, resolution, rendering, or mutation behavior.

### Menu

User-facing name for canonical Navigation. A Menu is a named, ordered tree in optional `bro/navigation.json`. Items may link to Pages by `pageId`, use safe external URLs, or form destinationless groups. Menu references block Page deletion until retargeted or removed.

### Redirect

Future-ready canonical URL rule in optional `bro/redirects.json`. The contract retains Redirect records and IDs for a later capability. MVP does not read, validate, mutate, render, or expose Redirects; Page/Menu commits preserve the untouched document.

### Template And Bro Slot

Developer-authored repository-local Template discovered under `templates/`. A Template uses declarative `bro-page` and `bro-slot` elements. Slots define typed editorial values and form structure. The CMS selects but never edits Templates.

### Canonical Content

Versioned JSON under `bro/` is canonical, human-readable source of editable content. Framework output is derived and never becomes a second editable content source.

### Framework Profile

Adapter selected globally by Site configuration. It validates framework semantics, creates scaffold files, discovers/interprets declarative Templates, maps Pages and local Assets, and provides render/build behavior. Astro is only MVP profile. Framework adapters preserve developer-authored native content.

### Setup

Repository validation and initialization. Initializable repositories receive a preview of added, changed, preserved, and deleted files. Existing content is preserved or replaced only after explicit User choice and destructive confirmation. Initial scaffold contains empty Page/Asset catalogs, example CMS Template, Astro runtime, and publishing workflow.

## Rules

- Browser performs semantic validation; GitHub remains authoritative for repository and merge acceptance.
- Structural validation errors block Save draft, Save, and Publish. Incomplete editorial values may be saved to a draft but block Publish.
- User edits one selected branch at a time. All Page and Menu mutations form one pending local change set before GitHub write.
- On production branch, pending changes offer Save draft or Publish. On valid non-production branch, Publish remains available with or without pending changes; Save appears only for pending changes.
- Publish on production commits directly. Publish on non-production branch commits pending changes then asks GitHub to merge branch into production. Bro does not resolve conflicts automatically or delete merged branches.
- Page creation starts with Template selection, then shows Slot-driven form. Saving form stages changes and returns to Page list; it does not create a GitHub commit.
- Page deletion requires named confirmation and valid canonical references. Sites may contain zero Pages.
- MVP preserves future-ready language, translation-group, and Redirect data without semantic interpretation. It removes partial i18n/Redirect UI, Worker commands, validators, and Astro renderers rather than leaving hidden behavior.
- Presentation components do not access GitHub providers, canonical JSON, Worker adapters, or browser credential storage directly.
- Tests target public Worker API, adapter ports, and observable UI behavior. Do not bind tests to component structure or provider internals.

## Deferred

- Internationalization UI, validation, resolution, rendering, and translation-group operations; contract metadata remains preserved.
- Redirect editor, validation, resolution, and rendering; canonical Redirect catalog remains preserved.
- Deployment monitoring, Action reruns, branch cleanup, collaboration, locks, and conflict-resolution UX.
- Standalone Asset inventory/cleanup workspace.
- Dynamic blocks, relations, external image URLs, additional Framework Profiles, and template-authoring SDK.
