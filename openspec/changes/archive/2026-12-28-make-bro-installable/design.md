# Design

## Context

- `dist/` comes from two builds: Bro (Vite 8, relative addresses) and the guide (VitePress, Vite 5, absolute `base`), in this order. Neither knows the files of the other.
- Bro uses `HashRouter`: its only document is `index.html`. Every chapter is an HTML file. No request needs to be redirected to `index.html`.
- The largest file is the Astro compiler of the preview (`astro-*.wasm`, 5.2 MB). It is loaded only when a preview opens, like `libsodium` and Tailwind.
- Without a connection Bro already shows "GitHub non è raggiungibile" with a retry, and keeps the token.
- `ContentArea` already asks for confirmation before leaving with unsaved changes (`beforeunload`).
- Logout deletes every cache whose name starts with `bro_` (`clearBroBrowserDataBestEffort`).

## Goals / Non-Goals

**Goals:** one application for Bro and the guide; versions that never mix; no code of our own for storing files.

**Non-Goals:** storing anything that comes from GitHub; a service worker during development.

## Decisions

### One manifest and one service worker

Both are at the root of Bro. Their scope includes `documentation/`, so the guide belongs to the same application: it opens in its window and is readable offline, whichever of the two was visited first.

Alternative: a second application for the guide. Its scope would be inside the other, browsers would offer two installations, and the versions could differ.

```json
{
  "name": "Bro CMS", "short_name": "Bro", "lang": "it",
  "start_url": "./", "scope": "./", "display": "standalone",
  "background_color": "#f6f8fa", "theme_color": "#ffffff",
  "icons": [
    { "src": "icons/icon.svg", "sizes": "any", "type": "image/svg+xml" },
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [{ "name": "Guida", "url": "documentation/" }]
}
```

Addresses are relative to the manifest, so they follow Bro to any directory. There is no `id`, because it would be relative to the origin and not to the manifest: without it, browsers use `start_url`. The colors are those of `index.css`. iPhone uses `apple-touch-icon` (180 pixels, opaque background). The PNG files are drawn once from `favicon.svg` and committed: a tool that generates them at every build would add a native dependency for five files that hardly change. The unused `public/vite.svg` is deleted.

### `workbox-build`, after both builds

```mermaid
flowchart LR
  A[pnpm build] --> B[pnpm guide:build] --> C[pnpm pwa:build] --> D[dist/sw.js] --> E[Upload of dist/]
```

`generateSW` reads the finished `dist/` and writes a service worker with the list of files and their versions.

```ts
// pwa/build.ts, run by Node.js without compilation
await generateSW({
  globDirectory: 'dist',
  swDest: 'dist/sw.js',
  // Everything, so that a new kind of file cannot be forgotten.
  globPatterns: ['**/*'],
  // GitHub Pages never shows this 404, because it is not at the root. VitePress reads the map only after a publication.
  globIgnores: ['sw.js', 'documentation/404.html', 'documentation/hashmap.json'],
  // Not `bro_`: logout deletes those caches, and this one has no data of the User.
  cacheId: 'bro-app',
  maximumFileSizeToCacheInBytes: 8 * 1024 ** 2,
  // Names that contain a hash: Vite writes `name-hash.js`, VitePress `name.hash.js` and `name.hash.lean.js`.
  dontCacheBustURLsMatching: /assets\/.*[-.][\w-]{8}(\.lean)?\.\w+$/,
  inlineWorkboxRuntime: true,
  sourcemap: false,
  cleanupOutdatedCaches: true,
  skipWaiting: false,
  clientsClaim: true,
})
```

Workbox only warns about a file that is too large and leaves it out: the script turns every warning into an error. It also fails when `dist/index.html` or `dist/documentation/index.html` is missing.

Alternatives:

- *`vite-plugin-pwa`*: runs inside the build of Bro, before the guide exists, and the guide would need its own plugin.
- *A service worker written by hand*: about 80 lines and no dependency, but replacing versions safely is exactly the part that is easy to get wrong.

### Everything in the offline copy, nothing at run time

The copy has 58 files, 7.8 MB, about 2.2 MB when compressed. It is downloaded after the page has loaded. Files with a hash in their name are not downloaded again if they have not changed.

The compiler is included although a preview needs GitHub: a tab that is still on the previous version must find the compiler of that version after a publication.

No other request is stored. Calls to GitHub are not intercepted, so no token or content can enter the cache.

Alternative: storing the large files only when they are used. The first visit would be lighter, but a tab on the previous version could no longer open a preview.

### Updates chosen by the User

```mermaid
stateDiagram-v2
  [*] --> Current
  Current --> Ready: a new service worker is waiting
  Ready --> Replaced: "Aggiorna" in this window, SKIP_WAITING
  Ready --> Replaced: "Aggiorna" in another window
  Ready --> [*]: every window closed, the next one has the new version
  Replaced --> [*]: reload
  note right of Ready: notice with "Aggiorna"
  note right of Replaced: this window reloads, the others show "Ricarica"
```

```mermaid
sequenceDiagram
  actor U as User
  participant A as Window A
  participant S as New service worker
  participant B as Window B
  A->>S: registration.update()
  S-->>A: installed, waiting
  A->>U: Notice with "Aggiorna"
  U->>A: Aggiorna
  A->>S: SKIP_WAITING
  S-->>A: controllerchange
  S-->>B: controllerchange
  A->>A: location.reload()
  B->>B: Notice with "Ricarica"
```

- After `controllerchange` the files of the previous version are gone, so window B has to reload soon, but only when the User decides.
- Consent is for one version: a window whose reload was cancelled does not reload by itself for a later one.
- If the User cancels the reload of window A because of unsaved text, A shows "Ricarica" like B.
- `clientsClaim: true` gives the copy also to the window of the first visit. Without it, that window would lose its files after a publication, and "Aggiorna" would not reload it, because `controllerchange` reaches only controlled windows. The first `controllerchange` of a window without an earlier version is therefore not an update.
- `registration.update()` runs when the window becomes visible again or receives the focus, at most once an hour.

`src/pwa/appVersion.ts` hides the browser API behind a small port, which the tests replace:

```ts
export type VersionState = 'current' | 'ready' | 'replaced'

/** Registers the service worker and reports the state of the version. */
export function watchAppVersion(
  container: ServiceWorkerContainer,
  onChange: (state: VersionState) => void,
  reload?: () => void,
): { apply(): void; stop(): void }
```

`main.tsx` starts it only in the production build and when `navigator.serviceWorker` exists. A failed registration is ignored: Bro works as before. The notice is under the header, with `role="status"`, on every screen.

The guide registers the same service worker from `transformHead`, which runs only during its build. It shows no notice, because there is nothing to lose: it follows the version of Bro, and a reader who opens only the guide sees a new version at the visit after its download. A guide window still open after an update has to be reloaded for a search not yet used.

### Typeface

`@fontsource/outfit/latin-900.css` replaces the links to Google Fonts in `index.html`, as designed in `present-bro-on-home`.

## Verified

With a trial of this configuration on the build of commit `f36e1b0`, in Chrome, served from `/bro-cms/`:

- `workbox-build` 7.4.1 installs with `--frozen-lockfile` and needs no new permission in `pnpm-workspace.yaml`;
- with the server stopped, Bro, the guide, a chapter never opened, and the search work, and the compiler is returned with the right type;
- with a token and no connection, Bro shows the error with the retry and keeps the token;
- the copy survives logout;
- a new version waits, the page keeps the previous one, and after `SKIP_WAITING` the first window reloads in the new version and the second is informed;
- Chrome reported no problem of the manifest for installation (the trial used only the SVG icon).

Not verified: Firefox, Safari, Android, and iPhone, and whether GitHub Pages compresses the `.wasm` file. Without compression the first download is about 6 MB.

## Risks / Trade-offs

- [A wrong service worker stays in the browsers] → Browsers look for a new `sw.js` at every visit, so the next publication corrects it. To remove it altogether, publish a `sw.js` that unregisters itself, as the README explains.
- [A User ignores the notice and stays on an old version] → It ends when all windows are closed. Two versions that write the same drafts are possible, as they already are today with two tabs.
- [The first visit downloads more] → After the page is ready, once, then only the differences.
- [On iPhone, iPad, and Mac with Safari the installed application has its own storage] → The token has to be entered again, and drafts of Safari are not visible there: the guide says so.
- [The sites of the same owner share the origin `*.github.io`] → The scope limits the service worker to the directory of Bro, and Workbox includes that scope in the name of the cache.
- [`workbox-build` adds about 3000 lines to the lockfile and a deprecated package, `glob` 11] → Used only for the build, on files of this repository.

## Migration Plan

1. Merge after `publish-user-guide`. The first publication creates the offline copy; open tabs are not affected.
2. To go back, revert the change and publish the `sw.js` that unregisters itself: deleting the file would leave the old version in the browsers.
