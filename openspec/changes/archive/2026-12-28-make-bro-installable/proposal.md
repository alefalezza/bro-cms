# Proposal

## Why

Bro is used often, but it lives in a browser tab, and without a connection neither Bro nor its guide opens. As a progressive web app (PWA) it can be installed like a program, opens at once, and keeps the guide readable offline.

## What Changes

- Add a web app manifest and icons, so that browsers offer to install Bro. The guide is part of the same app and is one of its shortcuts.
- Add a service worker that keeps a copy of all the files of Bro and of the guide. Without a connection, both open; the sites still need GitHub, and Bro says so.
- Tell the User when a new version is ready, and apply it only when they accept or when Bro is closed. Today a tab left open during a publication can fail when it loads the preview, because the files of its version are no longer online.
- Include the Outfit typeface in Bro instead of loading it from Google Fonts, so that the logo looks the same offline.
- Add one step to the publication, after the two builds, that lists the files for the offline copy and stops the publication when the list is not complete.
- Explain installation, updates, and offline use in the guide.

## Capabilities

### New Capabilities

- `installable-application`: installation of Bro and its guide, offline copy, and updates.

### Modified Capabilities

- `bro-publishing`: every publication includes the offline copy of Bro and of the guide.
- `user-documentation`: the guide can be read offline and explains the installation.

## Impact

- New: `public/manifest.webmanifest`, `public/icons/`, `pwa/build.ts`, `src/pwa/`, and a notice in `App.tsx`.
- Changed: `index.html`, `doc/.vitepress/config.ts`, `package.json`, `tsconfig.node.json`, `.github/workflows/deploy.yml`, README, `CONTEXT.md`, and chapters 2 and 11 of the guide.
- New dependencies: `workbox-build` (only for the build) and `@fontsource/outfit` (license OFL-1.1).
- Requires `publish-user-guide`, which builds the guide.
- `present-bro-on-home` also plans to include the typeface (its task 1.1): whichever change comes second finds it done.

## Non-goals

- Opening a site, or editing it, without a connection.
- Push notifications, publishing in the background, and distribution through application stores.
- A button of Bro that starts the installation: browsers already have theirs.
