# Proposal

## Why

The current contracts leave several important behaviors ambiguous: invalid repository configuration can be mistaken for an initialization candidate, repository listing is incomplete beyond the first page, browser cleanup does not define all Bro-owned storage surfaces, and CMS parsing does not define how extension fields behave. This change makes those behaviors explicit so later implementation work can proceed against deterministic contracts.

## What Changes

- Make a present but malformed or contract-invalid `/bro/config.json` take precedence over initialization eligibility and classify the repository as unsupported.
- Defer automatic pagination for the proof of concept: load the currently requested repository-listing page, keep page failures local to that page, and preserve existing eligibility filtering.
- Define logout as token/session invalidation followed by best-effort cleanup across Bro-owned `localStorage`, `sessionStorage`, IndexedDB, Cache Storage, and authenticated Worker state; preserve unrelated storage entries.
- Permit additional CMS object properties and require them to survive parsing and serialization.
- Do not add further navigation-tree constraints in this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `repository-selection`: define invalid-configuration precedence over initialization classification.
- `github-authentication`: define page-local repository listing failures, first-page retry behavior, and comprehensive best-effort Bro-owned browser-data cleanup.
- `cms-content-data`: define open-schema extension properties and round-trip preservation.

## Impact

Affected areas include repository classification and GitHub repository listing, browser storage and Worker logout cleanup, and the CMS content parser/serializer. The change defines behavior for future implementation as well as clarifying existing behavior; it does not itself implement those changes.
