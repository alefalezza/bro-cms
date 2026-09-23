# Design

## Context

See `proposal.md` for motivation and scope. The current implementation separates repository inspection/classification, authenticated repository listing, browser cleanup, and CMS parsing/serialization. The affected contracts are in the existing `repository-selection`, `github-authentication`, and `cms-content-data` capabilities.

## Goals / Non-Goals

**Goals:**

- Keep repository classification simple for the proof of concept while ensuring a present invalid `/bro/config.json` is not treated as a new repository.
- Keep listing-page failures local to the affected page or initial load so they do not crash or block the application.
- Invalidate the user session on logout and make a best-effort cleanup of Bro-owned browser data.
- Preserve unknown CMS JSON data recursively through parse and serialize round trips.

**Non-Goals:**

- Perfect validation or exhaustive error classification for `/bro/config.json`.
- Implementing complete API pagination in this change.
- Implementing CMS page editing, GitHub CMS file loading, or content-management UI.
- Adding new CMS navigation constraints beyond those already specified.
- Changing GitHub authentication credentials or token permissions.
- Clearing browser data not owned by Bro.

## Decisions

### Configuration classification precedence

The existing Bro configuration validator remains the source of truth. Classification follows this simple rule:

```text
valid config -> configured Site
present config that fails existing validation -> unsupported
no config -> evaluate empty/README-only initialization rules
```

This change does not attempt to improve every edge case in configuration detection or validation. Those can be refined in a later change.

### Listing pages and failures

The proof of concept loads the currently requested repository-listing page only. Complete pagination is explicitly deferred. A failure loading the first page produces an error state with a retry button; it does not make the application unusable. A failure loading a later page is shown for that page while previously loaded pages and unrelated application flows remain usable. The user can navigate to another page or retry.

### Best-effort browser cleanup

Logout first invalidates the authenticated token/session and sends the existing Worker logout/invalidation command, then makes a best-effort attempt to remove Bro-owned data from localStorage, sessionStorage, IndexedDB, Cache Storage, and Worker-owned authenticated state. Current browser-data ownership is determined by the `bro_` prefix for keys, database names, and cache names. Cleanup failures, including Worker cleanup failures, are not surfaced as fatal errors and do not block the sign-in transition or the rest of the application. Unrelated data is not removed.

### Recursive CMS extension preservation

CMS parsing will retain unknown properties instead of projecting objects down to only known fields. Validation continues to apply to required fields, while extension values are treated as arbitrary JSON values. Serialization emits the retained object graph, including nested objects and arrays in page-index entries, page documents, metadata, content, menus, and navigation nodes.

### Tests

Behavior will be proven through public parser/serializer APIs, repository classification/listing ports, and logout-facing APIs. External GitHub calls and browser storage surfaces will be mocked with typed test doubles. Tests will cover valid and present-invalid configuration, page-local listing failures and first-page retry, token invalidation with best-effort cleanup, unrelated-data preservation, and nested CMS round trips.

## Risks / Trade-offs

- [Repositories beyond the loaded page are not shown automatically] -> Defer complete pagination intentionally for the POC and let users request another page.
- [Configuration validation remains imperfect] -> Reuse the existing validator and schedule refinement separately if real repository cases expose gaps.
- [Browser APIs differ in cleanup support] -> Treat cleanup as best effort and never use broad destructive fallbacks.
- [Preserving unknown CMS data increases object retention] -> Preserve only JSON values and keep required-field validation unchanged.
- [A repository may change between listing and selection] -> Retain selection-time revalidation from the existing repository flow.

## Migration Plan

No data migration is required. Deploy the behavior behind the existing repository and logout flows. Existing `bro_` local/session keys remain compatible; Bro-owned IndexedDB databases and Cache Storage caches are cleaned on a best-effort basis during logout. Rollback consists of reverting the application change; repository contents and unrelated browser data are unaffected.
