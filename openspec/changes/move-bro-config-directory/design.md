## Context

See proposal.md for motivation. Repository eligibility currently fetches root-level `bro.config.json`, while project documentation already describes several `bro/` paths. No migration compatibility is required: the new location is the canonical contract.

## Goals / Non-Goals

**Goals:**

- Centralize Bro-owned files under `/bro`.
- Make `/bro/config.json` the only configuration lookup path.
- Establish stable names for future working-file locations without prematurely defining their data contracts.

**Non-Goals:**

- Reading, writing, validating, or creating the reserved page, navigation, redirect, and asset files.
- Backward-compatible recognition of root-level `bro.config.json`.
- Implementing repository initialization UI or content management.

## Decisions

### Use `/bro/config.json` exclusively

All configuration lookup, configured-repository filtering, and documentation move to `/bro/config.json`. A single canonical location avoids ambiguous repository state.

Alternative: accept both paths indefinitely. Rejected because it preserves an ambiguous contract and delays migration.

### Reserve paths without defining schemas

Document the six paths as part of the repository layout, but leave their file content, creation conditions, and application behavior to later capability changes.

Alternative: create placeholder files now. Rejected because empty schemas would imply behavior that is not designed yet.

## Risks / Trade-offs

- Existing repositories with only root-level configuration disappear from configured listings → migration requires moving the file to `/bro/config.json`.
- Future path details may need revision → only names are committed now; formats remain deferred.

## Migration Plan

1. Change Bro lookup logic and documentation to `/bro/config.json`.
2. Existing site owners move `bro.config.json` into `bro/config.json` in their repositories.
3. Roll back by restoring root-path lookup only if migration must be abandoned; do not support both locations simultaneously.
