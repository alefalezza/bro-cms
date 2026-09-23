## Context

See `proposal.md` for motivation and the accompanying specs for behavior. The current authentication module persists a token in local storage and token validation is not yet aligned with the browser-only Worker/port architecture in `CONTEXT.md`. Repository eligibility currently distinguishes only configured and empty repositories.

## Goals / Non-Goals

**Goals:**

- Derive repository eligibility deterministically from the current GitHub default branch.
- Revalidate eligibility when a repository is selected.
- Keep GitHub provider payloads and repository inspection outside React.
- Make logout remove every Bro-owned persisted and in-memory workspace record.

**Non-Goals:**

- Repairing malformed configuration, initializing repositories, or exposing unsupported repositories.
- Inspecting or mutating non-default branches.
- Deleting data owned by another browser origin or application.

## Decisions

### Inspect the GitHub default branch through the GitHub port

The Worker asks a GitHub port for each repository's default-branch tree and `/bro/config.json` content. A pure classifier maps that result to `configured`, `initializable`, or `unsupported`; React receives only presentation-ready outcomes.

The classifier accepts an empty tree and a tree containing only one root-level file whose name lowercases to `readme.md`. It validates `/bro/config.json` before returning `configured`; a missing, unreadable, malformed, or contract-invalid file is unsupported unless the tree independently meets the initialization rule.

Alternative: use repository size metadata to detect empty repositories. Rejected because it cannot distinguish README-only content and is not the authoritative default-branch tree.

### Keep unsupported repositories out of the selectable result

Repository listing filters unsupported results before they reach the UI. Selection repeats classification against GitHub so a stale list cannot enter a workspace or Setup flow. A successful configured-Site selection records the selected repository and routes to an empty index page reserved for future content-management tools.

Alternative: show unsupported repositories with remediation. Rejected for this MVP; the product deliberately provides neither remediation nor notification for them.

### Use Octokit inside the GitHub adapter

All GitHub reads use `@octokit/rest` through the GitHub adapter. The adapter converts GitHub responses into the narrow port values required by the classifier; React and the Worker do not consume provider response shapes.

Alternative: direct browser `fetch`. Rejected because project policy requires Octokit and it would leak provider handling into application code.

### Centralize Bro-owned browser-data cleanup

Logout invokes one application cleanup operation that clears the local-storage token and Bro-owned selection state, deletes Bro cache and pending-overlay IndexedDB records, and resets authenticated Worker memory. It must not call a broad browser-storage clear that could erase unrelated applications.

Alternative: let each feature remove its own data during logout. Rejected because newly added persistence is easily missed and logout would cease to be complete.

## Risks / Trade-offs

- Default-branch contents can change between listing and selection → reclassify at selection and deny entry when no longer eligible.
- Large repository trees increase API work → retrieve only the default-branch data needed for configuration and the root-content eligibility check.
- GitHub access failure can make a repository impossible to classify → treat it as unavailable for entry and retain no stale eligibility decision.
- Local browser storage can contain legacy Bro keys → include known legacy keys in the centralized cleanup operation; future Bro persistence must register with that operation.

## Migration Plan

1. Route GitHub repository inspection through the Worker GitHub port and Octokit adapter.
2. Replace the existing eligible-list filter with default-branch classification and revalidate on selection.
3. Route logout through the centralized Bro-data cleanup operation.
4. Roll back by restoring the prior list and logout behavior; no repository content is changed.
