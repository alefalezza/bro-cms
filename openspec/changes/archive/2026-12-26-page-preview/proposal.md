# Change: Page preview

## Why

Users can edit Pages but see the result only after publishing. A mistake is therefore visible to visitors before the User notices it.

## What Changes

- Show a preview beside the Page editor, updated while the User types.
- Render it with the Site's own layout, components, styles, and menus, directly in the browser.
- Show unfinished content that the build would refuse.
- Name the parts that only the real build can show.

## Impact

- New capability: `page-preview`.
- New dependencies: `@astrojs/compiler`, `astro` (server runtime only), `sucrase`, and `@tailwindcss/browser`. They are downloaded only when a preview opens.
- No change to files installed in Sites and no new token permission.
