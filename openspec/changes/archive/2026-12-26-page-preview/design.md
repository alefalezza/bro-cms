# Design

## Context

Bro has no backend, so nothing can run the Site's build before publishing. Building on GitHub Actions would take minutes for each change. The Astro compiler is also distributed as WebAssembly, and `bro/astro/content.ts` reads content only from files. Replacing those files with drafts is enough to render a Page without changing the Site's code.

## Architecture

```mermaid
sequenceDiagram
  actor User
  participant E as Editor
  participant C as CMS Worker (has token)
  participant P as Preview Worker (no token)
  participant F as Isolated frame
  User->>E: edit a field
  E->>C: save draft
  C-->>E: updated view
  E->>C: readPreviewFiles
  C->>C: follow imports from the Bro route
  C-->>E: sources and drafts
  E->>P: files and slug
  P->>P: compile, load modules, render
  P-->>E: HTML and notices
  E->>C: readAsset for each image, style, and font
  E->>F: complete document
  F-->>E: link clicked, scroll position
```

```mermaid
classDiagram
  class PreviewFiles { files paths }
  class PageRenderer { render(request) RenderedPage }
  class SiteModules { load(path) collectStyles() notices }
  class RenderedPage { html usesTailwind notices }
  class PreviewClient { render(request) dispose() }
  PreviewClient --> PageRenderer : Worker messages
  PageRenderer --> SiteModules : one per preview
  PageRenderer ..> PreviewFiles
  PageRenderer ..> RenderedPage
```

The Bro route is rendered as the build does: `getStaticPaths()` provides the props of the Page.

```ts
const { html, notices } = await preview.render({ ...await api.readPreviewFiles(owner, name), slug: 'contatti' })
```

## Decisions

- **Only used sources are downloaded.** Imports and `import.meta.glob` patterns are followed from the Bro route, level by level. Each version of a file is downloaded once per session and compiled once per open preview.
- **Site code never meets the token.** Components run in a Worker that receives only files and from which the functions for browser storage, other Workers, and messages between tabs are removed, so drafts are not reachable either. The frame has `sandbox="allow-scripts"` without `allow-same-origin`, so browser scripts of the Site have no access to storage or to the CMS page.
- **Site code can be stopped.** A page that takes longer than 30 seconds ends its Worker; the next preview starts another. Pages are rendered one at a time, and only the newest waiting request is kept.
- **Files are embedded.** The frame has no address from which to load Site files, so images, styles, fonts, and scripts are included in the document. Scripts are embedded as `data:` addresses, so the browser keeps their order and the effect of `defer`.
- **Unfinished content is completed.** Missing required text becomes empty, unknown sections and invalid menu items are left out, and unreadable Pages are ignored. Drafts are not changed.
- **Unavailable modules do not stop the page.** Framework components, npm packages, and entries of Astro content collections are replaced by a placeholder and listed. The placeholder accepts any use, as a component, function, object, or list, because the code that uses it is unknown.
- **On narrow screens the preview covers the whole window.** Everything it covers is also hidden from the keyboard and from screen readers, and Escape closes the preview.
- **Tailwind CSS 4** runs in the frame through its official browser build when a stylesheet imports it.

## Limits

- Not executed: integrations, Vite plugins, middleware, framework components, npm packages, Sass and Less, and component scripts with imports.
- Rendering uses the Astro version included in Bro, which can differ from the Site's version.
- A Tailwind configuration file or plugin is not applied, but is listed.
- Requests made by components to other sites work only if those sites accept browser requests.
- Astro content collections are empty, so a component that requires at least one entry stops the preview with an explanation.
- External SVG symbols (`<use href>`) are not shown, and page text that contains `import.meta.env` is altered.
- CSS Modules keep their original names, so equal names in two files can collide.
- Images are shown at their original size.
- Pages written by developers cannot be opened in the preview.
