# Design

## Decisions

- **`HashRouter` instead of `BrowserRouter`.** The browser never sends the part after `#` to the server, which always receives the address of `index.html`. The alternative, a `404.html` that redirects, answers with an error status and needs extra code.
- **The router is inside `App`**, so that the tests of the application use the same router as production.
- **`base: './'`** instead of the repository name. The document address never changes folder, so relative addresses are always correct, also with a custom domain or another host.

```mermaid
sequenceDiagram
  participant U as Browser
  participant P as GitHub Pages
  U->>P: GET /bro-cms/ (reload of /bro-cms/#/sites/owner/name/pages)
  P-->>U: index.html
  U->>P: GET /bro-cms/assets/...
  U->>U: HashRouter opens /sites/owner/name/pages
```

## Risks

- All project sites of a GitHub account share one origin, `<account>.github.io`, and therefore browser storage. A script in a Site published there can read the token that Bro keeps in `localStorage`, and read, change, or delete the unpublished changes in IndexedDB. A custom domain for Bro removes the problem; to be decided before production.
