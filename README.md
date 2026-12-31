# Bro - Github CMS

This is a CMS for Bro-managed websites in GitHub repositories.

> Bro recognizes configured sites, existing Astro sites that can adopt Bro, and empty repositories ready for initialization. Activation adds files only; see `openspec/specs/site-activation`.

To use Bro on your own site, read the [user guide](https://alefalezza.github.io/bro-cms/documentation/) (in Italian). Its source is in [`doc/`](doc/README.md).

## Bro Repository Layout

- `bro/config.json`: site configuration, with the languages when there are several, and the FTP server when the site is published there
- `bro/pages/<slug>.json`: pages made of typed sections; directories become parts of the address, so `servizi/consulenza.json` is `/servizi/consulenza/`. In a site with several languages, `en.json` is the English home and `en/about.json` an English page
- `bro/navigation.json`: menus, each with its language unless it is the default one
- `bro/redirects.json`: old addresses and where they lead
- `bro/sections.json`: layouts and section types available to editors
- `bro/astro/`: adapter that turns Bro content into Astro pages during the build
- `bro/deploy/ftp.mjs`: script that uploads the built site to an FTP server, only when that is the destination
- `.github/workflows/bro-deploy.yml`: workflow that builds and publishes the site
- `src/components/bro/<type>.astro`: component that renders a section type
- `src/layouts/BroPage.astro`: frame of the pages; it belongs to the site, and Bro replaces it only while nobody has changed it
- `src/pages/[...broPage].astro` and `src/pages/[...zBroRedirect].astro`: routes that build pages and redirects; do not rename the second one, because its name gives precedence to every other page

The files installed in activated sites live under `site/` in this repository. Sites already active receive a new version only if Bro recognizes the old one by its Git hash, so after a change to one of the files listed in `src/content/adapterVersions.ts`, add its new hash at the end of its list. A test reminds you.

- `adapterVersions` lists files of `site/bro/astro/`. If a function needs the new version, raise its number in `requiredVersions` too.
- `layoutVersions` lists the three layouts that Bro installs as `src/layouts/BroPage.astro`. Before changing one, copy the released version to `src/test/releasedLayouts/` and add it to `src/content/broLayout.test.ts`, which checks that Bro still replaces it.

## Editing content

Pages, menus, and redirects are edited in the browser and saved there as unpublished changes. **Pubblica** sends them to the default branch in one commit, then shows the result of GitHub Actions. The preview renders the page with its unpublished changes, using the site's own Astro components: it is open beside the editor from 1200 pixels, while on narrower windows **Mostra anteprima** opens it over the editor (`openspec/specs/page-preview`). See `openspec/specs/page-editing`, `menu-editing`, and `content-publishing`.

In **Lingue** a site can offer several languages. The settings are saved at once with a commit of their own; pages then have translations and each language has its own menus. See `openspec/specs/site-languages`.

## Assistant

**Assistente** opens an optional assistant, which answers questions and proposes changes to the drafts through a provider connected by the user, or a program on their computer. Its code is in `src/assistant/` and is downloaded only when the panel opens; the panel and the providers come from the library `bro-ai-assistant`. It never receives the GitHub token, and every change needs a confirmation. See the [chapter of the guide](doc/13-assistente.md) and `openspec/specs/ai-assistant`.

The chapters of the guide are also what the assistant knows about Bro: keep them correct when a screen changes.

## Publishing destination

In **Pubblicazione** a site can move from GitHub Pages to a hosting plan with FTP, and back. The settings are in `bro/config.json`; the credentials are only in the GitHub secrets `BRO_FTP_USERNAME` and `BRO_FTP_PASSWORD`, so the token needs the **Secrets** permission, or the user creates them on GitHub. Bro also saves `BRO_FTP_SERVER`, so that credentials never reach another server.

Each deployment uploads only what changed and deletes only files that an earlier deployment uploaded, listed on the server in `.bro-deploy.json` and `.bro-deploy.2.json`. Do not delete those files: without them, old pages stay online. See `openspec/specs/site-deployment`.

## Development

Bro needs [Node.js](https://nodejs.org) 24 (24.15 or later) and [pnpm](https://pnpm.io/installation). The version of pnpm is declared in `packageManager` in `package.json`; a different installed version downloads and uses that one.

```bash
pnpm install
pnpm dev
```

`pnpm dev` serves Bro at `http://localhost:5173`. There is no backend: Bro opens on its presentation, where **Connetti GitHub** asks for a GitHub token, as described in the [user guide](doc/02-primo-accesso.md). Use a test repository, because **Pubblica** writes to it.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm test` | All tests, once |
| `pnpm test src/App.test.tsx` | The tests of one file |
| `pnpm exec vitest` | Tests that run again after each change |
| `pnpm lint` | ESLint |
| `pnpm build` | Type check and production build in `dist/` |
| `pnpm preview` | Serves the production build |
| `pnpm guide` | The user guide, updated while you write it |
| `pnpm guide:build` | Builds the guide in `dist/documentation/` and checks its links; run it after `pnpm build`, which empties `dist/` |
| `pnpm pwa:build` | Writes `dist/sw.js`, with the list of the files for the offline copy; run it after the other two builds |
| `pnpm add <package>` | Adds a dependency; `-D` for development only |

Run tests, lint, and build before a commit; the workflow that publishes Bro runs them again. Commit `pnpm-lock.yaml` together with `package.json`, and do not use npm or Yarn here: they would create a second lockfile. The rules for contributions are in `AGENTS.md`, the terms and architecture in `CONTEXT.md`, and the specifications in `openspec/`.

This concerns only Bro. A site managed with Bro keeps its own package manager: when Bro generates the workflow of the site, it chooses the commands from the lockfile (npm, pnpm, Yarn, or Bun; npm if there is none).

If `node_modules` was installed with npm, delete it once before `pnpm install`.

## User guide

The guide is written in Markdown in `doc/` and becomes a website with [VitePress](https://vitepress.dev), configured in `doc/.vitepress/`. To add a chapter, create a file with the next number, such as `14-title.md`, starting with a `#` heading, and add it to the index in `doc/README.md`. Use relative links between files, so that they also work on GitHub. A link to a chapter or heading that does not exist stops the build, and therefore the publication of Bro.

`bro` in `doc/.vitepress/config.ts` is the address of Bro, which contains the guide: change it with a custom domain or another repository name. The **Guida** icon of Bro works only where both are published, not with `pnpm dev`.

## Publishing Bro

After every push to `master`, `.github/workflows/deploy.yml` runs lint, tests, both builds, and `pnpm pwa:build`, then publishes Bro to GitHub Pages, at <https://alefalezza.github.io/bro-cms/>, with the guide in `documentation/`. Enable it once in **Settings > Pages > Source: GitHub Actions**.

## Installable application

Bro and its guide are one progressive web app: `public/manifest.webmanifest` describes it, and the service worker written by `pwa/build.ts` keeps a copy of every file in `dist/`, so that both open without a connection. A new version waits until the User accepts it or closes every window. `pnpm dev` and `pnpm guide` register no service worker. To try it, run the three builds and serve `dist/` from a directory named `bro-cms`.

Deleting `sw.js` does not remove it from the browsers that have it. To do that, remove the step `pnpm pwa:build` from the workflow, which would overwrite it, remove the registrations in `src/main.tsx` and `doc/.vitepress/config.ts`, and publish this file as `public/sw.js`:

```js
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith('bro-app') && name.endsWith(self.registration.scope)).map((name) => caches.delete(name))))
    .then(() => self.registration.unregister()),
))
```

## Next steps

Work left for later is listed under "Deferred" in `CONTEXT.md`.

## License

[MIT](LICENSE)
