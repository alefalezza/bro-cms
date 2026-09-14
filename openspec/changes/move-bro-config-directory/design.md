## Context

See proposal.md for motivation. Repository eligibility and documentation use `/bro/config.json`, while the `/bro` directory also reserves paths for future working files.

## Goals / Non-Goals

**Goals:**

- Centralize Bro-owned files under `/bro`.
- Make `/bro/config.json` the only configuration lookup path.
- Establish stable names for future working-file locations without prematurely defining their data contracts.

**Non-Goals:**

- Reading, writing, validating, or creating the reserved page, navigation, redirect, and asset files.
- Implementing repository initialization UI or content management.

## Decisions

### Use `/bro/config.json` exclusively

All configuration lookup, configured-repository filtering, and documentation use `/bro/config.json`. A single canonical location avoids ambiguous repository state.

### Reserve paths without defining schemas

Document the six paths as part of the repository layout, but leave their file content, creation conditions, and application behavior to later capability changes.

Alternative: create placeholder files now. Rejected because empty schemas would imply behavior that is not designed yet.

## Risks / Trade-offs

- Future path details may need revision → only names are committed now; formats remain deferred.
