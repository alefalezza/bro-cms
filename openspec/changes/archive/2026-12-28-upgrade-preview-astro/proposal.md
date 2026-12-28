# Proposal

## Why

New Sites use Astro 7, while the preview still renders them with the runtime of Astro 6.

## What Changes

- Update the `astro` dependency of Bro to 7.5.3, the version that new Sites receive.
- Update Vite to 8, the version that Astro 7 uses, and its React plugin to 6, so that only one Vite is installed.
- Adapt the placeholder of unavailable modules, which made Astro 7 recurse without end.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-preview`: the Astro version that renders the preview.

## Impact

- `package.json`, the lockfile, and `src/preview/placeholder.ts`. No change to the files installed in Sites.
- Vite 8 bundles Bro with Rolldown: the production build and its Workers are verified in a browser.
