## Context

See `proposal.md` for motivation. `/bro/config.json` currently has no schema, while repository selection needs a stable validity decision and the Astro profile is the only MVP framework.

## Goals / Non-Goals

**Goals:**

- Validate the minimum configuration contract in one shared boundary.
- Preserve unknown configuration properties for future capabilities.
- Provide a resolved production branch to consumers.

**Non-Goals:**

- Defining Page, Menu, Asset, Redirect, or internationalization data formats.
- Supporting framework profiles other than Astro.
- Implementing configuration editing or migration UI.

## Decisions

### Validate a minimal open JSON object

The validator accepts only JSON objects with a `MAJOR.MINOR.PATCH` numeric semantic-version string, a non-blank `websiteName`, and `framework: "astro"`. It rejects malformed JSON, arrays, primitives, missing fields, and invalid field values. It permits unknown properties unchanged.

Alternative: reject unknown properties. Rejected because future Bro data must extend configuration without making existing Sites unsupported.

### Resolve production branch during validation

The validator exposes `productionBranch` as `main` when omitted and accepts a non-empty configured branch name. Consumers receive the resolved value instead of each applying its own fallback.

Alternative: make `productionBranch` mandatory. Rejected because `main` is the established default.

## Risks / Trade-offs

- Future contract versions might need incompatible semantics → retain the version field and add version-specific validation when such a version is introduced.
- Git branch-name constraints are broader than non-empty text → rely on GitHub to authoritatively reject invalid branch names when a branch is used.

## Migration Plan

1. Add the shared configuration validator and tests.
2. Make repository classification use it instead of JSON parsing alone.
3. Make setup scaffolding emit the required fields.
4. Roll back by accepting parseable JSON again; repository content is not migrated.
