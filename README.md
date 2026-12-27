# Bro - Github CMS

This is a CMS for Bro-managed websites in GitHub repositories.

> Bro recognizes configured sites, existing Astro sites that can adopt Bro, and empty repositories ready for initialization. Activation adds files only; see `openspec/specs/site-activation`.

To use Bro on your own site, read the [user guide](doc/README.md) (in Italian).

## Bro Repository Layout

- `bro/config.json`: site configuration, with the FTP server when the site is published there
- `bro/pages/<slug>.json`: pages made of typed sections; directories become parts of the address, so `servizi/consulenza.json` is `/servizi/consulenza/`
- `bro/navigation.json`: menus
- `bro/redirects.json`: old addresses and where they lead
- `bro/sections.json`: layouts and section types available to editors
- `bro/astro/`: adapter that turns Bro content into Astro pages during the build
- `bro/deploy/ftp.mjs`: script that uploads the built site to an FTP server, only when that is the destination
- `.github/workflows/bro-deploy.yml`: workflow that builds and publishes the site
- `src/components/bro/<type>.astro`: component that renders a section type
- `src/pages/[...broPage].astro` and `src/pages/[...zBroRedirect].astro`: routes that build pages and redirects; do not rename the second one, because its name gives precedence to every other page

The files installed in activated sites live under `site/` in this repository. After a change to `site/bro/astro/content.ts` or `contract.ts`, add the new Git hash to `src/content/adapterVersions.ts`: a test reminds you.

## Editing content

Pages, menus, and redirects are edited in the browser and saved there as unpublished changes. **Pubblica** sends them to the default branch in one commit, then shows the result of GitHub Actions. **Mostra anteprima** renders the page with its unpublished changes, using the site's own Astro components (`openspec/specs/page-preview`). See `openspec/specs/page-editing`, `menu-editing`, and `content-publishing`.

## Publishing destination

In **Pubblicazione** a site can move from GitHub Pages to a hosting plan with FTP, and back. The settings are in `bro/config.json`; the credentials are only in the GitHub secrets `BRO_FTP_USERNAME` and `BRO_FTP_PASSWORD`, so the token needs the **Secrets** permission, or the user creates them on GitHub. Bro also saves `BRO_FTP_SERVER`, so that credentials never reach another server.

Each deployment uploads only what changed and deletes only files that an earlier deployment uploaded, listed on the server in `.bro-deploy.json` and `.bro-deploy.2.json`. Do not delete those files: without them, old pages stay online. See `openspec/specs/site-deployment`.

## Publishing Bro

After every push to `master`, `.github/workflows/deploy.yml` runs lint, tests, and build, then publishes Bro to GitHub Pages. Enable it once in **Settings > Pages > Source: GitHub Actions**.

## Next steps

1. publish Bro on GitHub Pages for the first time (`openspec/changes/publish-bro`)

Work left for later is listed under "Deferred" in `CONTEXT.md`.
