# Design

## Context

GitHub OAuth web and device flows cannot complete from a browser: `github.com/login/device/code` and `github.com/login/oauth/access_token` return no CORS headers (checked 2026-12-26). A fine-grained personal access token remains the only credential compatible with a backend-free CMS.

## Decisions

### Inspect repositories in batches

REST lists every accessible repository, following pagination. One GraphQL query per 50 repositories then reads root entries, `bro/config.json`, `package.json`, archive state, permission, and default branch. A list of 130 repositories takes 6 requests, including user validation, instead of 202 for the first 100. GraphQL also reports `isEmpty`, so a missing tree is never mistaken for an empty repository.

### The URL identifies the site

`/sites/:owner/:repository` always reads the repository and renders the screen for its current status. No route depends on navigation state.

```mermaid
stateDiagram-v2
  [*] --> Opening
  Opening --> Configured: valid bro/config.json
  Opening --> Setup: empty or README only
  Opening --> Adoptable: Astro project without Bro
  Opening --> Incompatible: read-only, invalid config, or not Astro
  Opening --> Failed: GitHub or Worker failure
  Failed --> Opening: retry
  Setup --> Configured: initialized
  Setup --> Setup: initialization failed
```

### Session before routes

The application gives the token to the Worker before rendering any route. If the Worker fails, pending requests are rejected; the next call starts a new Worker and restores the token first.

```mermaid
sequenceDiagram
  participant UI
  participant Client as CMS client
  participant W1 as Worker
  participant W2 as New Worker
  UI->>Client: listSites
  Client->>W1: listSites
  W1--xClient: failure
  Client-->>UI: worker-failed
  UI->>Client: retry listSites
  Client->>W2: setToken, listSites
  W2-->>UI: sites
```

### Typed failures

Errors cross the Worker boundary as a code, and the interface maps each code to one message:

```ts
type CmsErrorCode =
  | 'unauthorized' | 'forbidden' | 'rate-limited' | 'not-found'
  | 'conflict' | 'unavailable' | 'not-eligible'
  | 'unreadable' | 'worker-failed' | 'unknown'
```

Only `unauthorized` for the current token ends the session and removes the stored token, at startup or during use.

## Risks

- GitHub reports the user's repository permission, not the token's. A repository outside the token's selection can look writable and then reject the write; the interface explains the missing permission at that point.
- The flow has been tested against simulated responses. It still needs a check with a real fine-grained token.
