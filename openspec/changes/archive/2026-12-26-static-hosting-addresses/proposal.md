# Proposal

## Why

Bro will first be published on GitHub Pages, which serves only existing files and cannot send every address to the application. Reloading `/sites/owner/name/pages` there would show "404". A project site is also published in a folder, such as `/bro-cms/`, where the build does not find its own files.

## What Changes

- Put the address of each screen after `#`, for example `/bro-cms/#/sites/owner/name/pages`.
- Build with relative addresses, so that the application works in any folder.
- **BREAKING**: saved links without `#` no longer open their screen.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-navigation`: adds the addresses of the screens.

## Impact

- `App.tsx`, `main.tsx`, and `vite.config.ts`.
- No change to the addresses of the Sites managed with Bro.
- The workflow that publishes Bro itself is not part of this change.
