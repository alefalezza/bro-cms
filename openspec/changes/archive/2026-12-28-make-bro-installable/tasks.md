# Tasks

## 1. Installation

- [x] 1.1 Replace Google Fonts with `@fontsource/outfit`, unless `present-bro-on-home` has already done it. Verify in a browser that the login screen makes no request to other servers and that the logo looks the same.
- [x] 1.2 Add the icons, the manifest, `theme-color`, and `apple-touch-icon`, link them in `index.html`, and delete `public/vite.svg`. Verify that Chrome reports no problem for installation when `dist/` is served from `/bro-cms/`, and look at the maskable icon cut to a circle.

## 2. Offline copy

- [x] 2.1 Add `workbox-build`, `pwa/build.ts`, and the script `pwa:build`, and include `pwa/` in the type check. Verify with tests on a small temporary directory that the files of Bro and of the guide are listed, and that a missing guide and a file that is too large make it fail with a clear message. Verify that a clean copy installs with `--frozen-lockfile`.
- [x] 2.2 Register the service worker in the production build of Bro and in the guide. Verify in a browser, with the server stopped, that Bro, a chapter never opened, and the search work, starting from Bro and starting from the guide, and that `pnpm dev` and `pnpm guide` register nothing.
- [x] 2.3 Verify in a browser that after opening a Site, editing, and previewing, the cache contains only files of Bro, and that it survives logout. Add a test that logout keeps the cache of the application.

## 3. Updates

- [x] 3.1 Add `watchAppVersion` with tests through its port: version ready, update accepted, update made in another window, check when the window becomes visible, and browser without support or with a failed registration.
- [x] 3.2 Add the notice to `App.tsx`, with tests for "Aggiorna" and "Ricarica". Verify in a browser with two builds and two windows: the preview of the old version still works before the update, the drafts remain, unsaved text asks for confirmation, and the second window does not reload. Check the notice at 320 and 1280 pixels and with the keyboard.

## 4. Publication and documentation

- [x] 4.1 Add `pnpm pwa:build` to `deploy.yml` after the guide. Verify that the commands of the workflow succeed in this order in a clean copy.
- [x] 4.2 Explain installation, offline use, and updates in chapter 2 of the guide, and what to do when Bro does not update in chapter 11. Verify with `pnpm guide:build`.
- [x] 4.3 Describe the command, the order of the builds, and how to remove the service worker in the README, and the rule about what the offline copy may contain in `CONTEXT.md`.

## 5. Checks

- [x] 5.1 Run tests, lint, the two builds, and `pwa:build`, and validate the change with OpenSpec.
- [x] 5.2 Run a complete code review with a sub-agent and resolve its findings.
- [x] 5.3 After the publication, install Bro on a computer, on Android, and on iPhone, open it without a connection, and publish a second version to see the notice.
