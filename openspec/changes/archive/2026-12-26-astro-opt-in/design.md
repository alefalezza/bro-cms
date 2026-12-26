# Design

## Context

Bro data is not a native Astro format. That is acceptable because activation also installs the code that converts it. The conversion runs inside Astro, so it behaves the same locally, in GitHub Actions, and for any hosting target.

A prototype on Astro 7.5.3 (2026-12-26) confirmed that JSON Pages, the home page, a menu, Markdown fields, and Bro areas embedded in a developer page all build to static HTML. It added no dependencies and changed no existing files. When a Bro Page and a developer page share a path, Astro renders the developer page.

## Data flow

```mermaid
flowchart LR
  CMS[Bro CMS] -->|one commit| Repo[(GitHub repository)]
  Repo --> Data[bro/pages/*.json<br/>bro/navigation.json]
  Repo --> Dev[Developer pages<br/>and components]
  Data --> Adapter[bro/astro adapter]
  Adapter --> Route["src/pages/[...broPage].astro"]
  Route --> Build[astro build]
  Dev --> Build
  Build --> Dist[Standard static site]
  Dist --> Pages[GitHub Pages]
  Dist -.later.-> FTP[FTP]
```

## File ownership

| Path | Purpose | Owner after installation |
|---|---|---|
| `bro/config.json`, `bro/pages/`, `bro/navigation.json` | Content | CMS |
| `bro/astro/` | Adapter and vendored Markdown renderer | Bro; replaced on upgrade |
| `bro/sections.json` | Section and layout definitions | Developer |
| `src/pages/[...broPage].astro`, `src/components/bro/`, `src/layouts/BroPage.astro` | Rendering | Developer; never overwritten |
| `.github/workflows/bro-deploy.yml` | Build and deploy | Developer; optional, not selected by default when workflows exist |

## Page format

```json
{
  "title": "Chi siamo",
  "layout": "standard",
  "areas": {
    "main": [
      { "id": "a1", "type": "hero", "title": "Dal 1980 al vostro fianco" },
      { "id": "b2", "type": "text", "body": "Testo **formattato**" }
    ]
  }
}
```

`bro/sections.json` is the single source for CMS forms and build validation:

```json
{
  "layouts": [{ "name": "standard", "label": "Standard", "areas": [{ "name": "main", "label": "Contenuto" }] }],
  "sections": [{
    "type": "hero", "label": "Testata",
    "fields": [
      { "name": "title", "label": "Titolo", "type": "text", "required": true },
      { "name": "image", "label": "Immagine", "type": "image" }
    ]
  }]
}
```

Field types: `text`, `longtext`, `markdown`, `image`, `link`, `boolean`, `select`, and `list`. A `list` contains fields of the other types and cannot contain another `list`. Initial sections: hero, text, text with image, cards, and call to action.

## Class model

```mermaid
classDiagram
  class Page { slug title layout }
  class Area { name }
  class Section { id type values }
  class SectionType { type label }
  class Field { name label type required }
  class Menu { name }
  class MenuItem { label slug url }
  Page "1" *-- "1..*" Area
  Area "1" *-- "*" Section
  Section "*" --> "1" SectionType
  SectionType "1" *-- "1..*" Field
  Menu "1" *-- "*" MenuItem
  MenuItem "1" *-- "*" MenuItem
  MenuItem "*" --> "0..1" Page
```

## Adapter

```ts
// bro/astro/content.ts
const files = import.meta.glob('/bro/pages/*.json', { eager: true, import: 'default' })

export function getBroPages(): BroPage[]
export function getBroPage(slug: string): BroPage | undefined
export function getBroMenu(name: string): BroMenuItem[]
```

The added route calls `getBroPages()` from `getStaticPaths()` and declares `prerender = true`. A developer can instead manage part of an existing page:

```astro
---
import BroArea from '../../bro/astro/BroArea.astro'
---
<MyLayout><BroArea page="home" area="main" /></MyLayout>
```

A section of type `hero` is rendered by `src/components/bro/hero.astro`; adding a type requires its definition and that component. Without an `area`, `BroArea` renders every area, so content in a new area never disappears silently. `bro/astro/BroMenu.astro` renders a named menu.

`bro/astro/contract.ts` validates content in both places: the CMS imports the same file that it installs.

The files to install live under `site/` in this repository. The Worker embeds them; the interface receives only their paths.

## Activation

```mermaid
sequenceDiagram
  actor User
  participant CMS
  participant GitHub
  User->>CMS: Open an adoptable Site
  CMS->>GitHub: Read file tree and branch head
  CMS-->>User: Choices, files to add, problems
  User->>CMS: Activate
  CMS->>GitHub: Reread branch head
  alt head unchanged and no conflicts
    CMS->>GitHub: Create one commit
    CMS-->>User: Site ready
  else head changed
    CMS-->>User: Show an updated preview
  end
```

## Decisions

- **No dependency changes.** Editing `package.json` without its lockfile breaks `npm ci`, so the Markdown renderer is vendored in `bro/astro/`.
- **Direct imports, not content collections.** Collections require editing the developer's `content.config.ts`. Developers can still load `bro/pages/*.json` in a collection.
- **No page index.** Filenames identify Pages; Git records authors and dates. This removes a source of conflicts and invalid Sites.
- **Developer pages win.** The CMS warns when a Bro Page has the same path as a developer page.
- **Validation during build.** Invalid data stops the build with the file and field name, leaving the published Site unchanged.
- **First commit in an empty repository.** GitHub's Git Data API refuses repositories without commits. The Contents API first creates a README, then one commit adds the rest. If the second step fails, the repository is still eligible.
- **Exact Astro version in new Sites.** `package.json` pins the version tested with the scaffold. No lockfile is generated, so indirect dependencies are resolved at installation.

## Risks

- A root catch-all route such as `src/pages/[...slug].astro` competes with the Bro route. Activation requires a URL prefix, stored as `pagesPrefix` in `bro/config.json`. Starlight is treated the same way because its route is not visible among the files.
- Existing layouts have different properties. The generated `BroPage.astro` passes only `title`; a developer may need to adjust it. Only layouts with general-purpose names are selected by default.
- The workflow publishes `dist/`. Projects with another output directory, a server adapter, or a composite build script need manual changes.
- Menu links end with `/`. Sites that publish `page.html` files need a hosting service that resolves both forms.
- Recent pnpm versions stop installation when dependency build scripts are not approved in the project.
- GitHub Pages must use GitHub Actions as its source. The requested token cannot change that setting, so the CMS gives a one-time link to the repository settings.
