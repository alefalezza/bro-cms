# Design

## Context

- `doc/` contains `README.md`, the index, and twelve chapters in plain Markdown, linked with relative links to files and headings. They have to stay readable on GitHub.
- Bro uses Vite 8 and is published from `dist/` with relative addresses.
- The change `user-guide` proposed a page `doc.html` rendered by Bro itself. Search and navigation would have to be written and maintained here.

## Decisions

### VitePress 1

It reads the files as they are: the first heading is the title of the page, and links between `.md` files become links between pages. Search, chapters, and dark theme are included, and none of them needs an external service. The theme without its typeface is used, because the complete one loads it from Google.

Version 1.6.4 is the stable one and needs Vite 5, which pnpm installs beside the Vite 8 of Bro. Version 2 uses Vite 8 but is still an alpha: moving to it will be a separate change.

Alternatives:

- *Starlight*: requires a title in the front matter of every file and does not convert links between `.md` files, so the guide would need a conversion step.
- *`doc.html` in Bro*: lighter, but without search and with every chapter behind `#`, where search engines do not see it.
- *Only GitHub*: no search, and an interface made for code.

### Two builds, one directory

```mermaid
flowchart LR
  L[Lint and tests] --> A[pnpm build] --> D[dist/]
  D --> G[pnpm guide:build] --> E[dist/documentation/]
  E --> U[Upload of dist/] --> P[GitHub Pages]
```

The order matters: the build of Bro empties `dist/`. The guide is a separate command, so that `pnpm build` stays fast and the application does not depend on VitePress.

```json
{
  "guide": "vitepress dev doc",
  "guide:build": "vitepress build doc"
}
```

### Configuration

```ts
// doc/.vitepress/config.ts
export default defineConfig({
  lang: 'it',
  title: 'Guida a Bro',
  base: '/bro-cms/documentation/',
  outDir: '../dist/documentation',
  // GitHub shows README.md as the page of a directory; a website needs index.html.
  rewrites: { 'README.md': 'index.md' },
  markdown: { anchor: { slugify: githubSlug }, config: /* applies websiteLink */ },
  themeConfig: { search: { provider: 'local' } /* sidebar, Italian labels, link to Bro */ },
})
```

The links of VitePress to the previous and next chapter are off, because every chapter already ends with its own.

Two differences from GitHub break links, and the check of VitePress does not report them:

| Link in a chapter | On GitHub | VitePress without changes |
| --- | --- | --- |
| `README.md` | The index | `README.html`, which does not exist because of the rewrite |
| `#un-sito-in-più-lingue` | Keeps the accent | The heading becomes `un-sito-in-piu-lingue` |

`githubSlug` builds the identifiers of headings like GitHub, and `websiteLink` sends links to `README.md` to the index:

```ts
const githubSlug = (text: string) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
```

The sidebar is read from the numbered files and their first headings, so a new chapter needs no change to the configuration.

VitePress needs an absolute `base`. With a custom domain, or in a fork with another name, that line has to change.

### Installation with pnpm

`esbuild`, a dependency of Vite 5, declares an installation script. pnpm does not run it and stops with `ERR_PNPM_IGNORED_BUILDS`, which would also stop the workflow. The script only prepares a faster start, so it is refused explicitly:

```yaml
# pnpm-workspace.yaml
allowBuilds:
  esbuild: false
```

`@docsearch/react`, the external search that the guide does not use, wants React 18: pnpm reports it, but installation and builds succeed.

### Checks

The rules for links are in `doc/.vitepress/links.ts` and have their own tests. No test builds the guide: it would take several seconds and VitePress is not code of Bro. Instead, the `buildEnd` hook of the configuration reads the generated pages and fails when a link leads to a page or heading that does not exist. A broken link therefore stops the publication, like a failed test. So does a Markdown file that is neither `README.md` nor a numbered chapter, because it would be published without appearing in the list.

### Link in Bro

An icon with a question mark, named "Guida", is in every header, before the session. It is also shown without a session, because the second chapter explains how to obtain the token. It opens a new tab, so that the User keeps the current screen.

The address is relative, `documentation/`, so it follows Bro to any domain or directory and always leads to the guide of the same version. `pnpm dev` serves only Bro: there the guide is read with `pnpm guide`.

On telephones, the header of an open Site hides the avatar to make room for the icon; the login stays.

## Verified

In a clean copy of the repository, with pnpm 12.31.0, Node.js 24, Vite 8.4.6, and VitePress 1.6.4:

- installation with `--frozen-lockfile` fails without `allowBuilds` and succeeds with it;
- type check, lint, and the builds of Bro and of the guide succeed, and the guide takes about 6 seconds;
- with the two corrections, all 165 internal links lead to an existing page and heading.

## Risks / Trade-offs

- [VitePress 1 stays on Vite 5, which may stop receiving corrections] → Used only during the build, on files of this repository; the published guide is static.
- [Vue syntax in a chapter, such as `{{ … }}`, would be executed] → The configuration writes the braces as entities, so they appear as on GitHub, also in code within a sentence; VitePress already leaves blocks of code as text.
- [A wrong address of the guide, opened directly, shows the page of GitHub Pages and not ours] → GitHub Pages uses only a `404.html` at the root. Accepted: links are checked, and Bro has no other pages.
- [The guide and Bro have the same origin, so its scripts could read the token stored by Bro] → It contains only VitePress and files of this repository, and loads nothing from other servers.
- [Installation downloads more packages] → About 100 MB more on the computer of a developer; the pnpm cache reduces it in the workflow.
