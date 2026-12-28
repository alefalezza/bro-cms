# Proposal

## Why

The user guide in `doc/` can be read only on GitHub. It has no search, Users of Bro may not know GitHub well, and nothing in Bro leads to it.

## What Changes

- Build the guide with VitePress, from the same Markdown files, as a website with search, a list of chapters, and an address for each chapter.
- Publish it with Bro, in the same workflow, at `https://alefalezza.github.io/bro-cms/documentation/`.
- Add a **Guida** icon to the header of Bro, with or without a session, that opens it in a new tab.
- Add the commands to write and build the guide to `package.json` and the README.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-documentation`: the guide is also a website, whose links work as on GitHub.
- `bro-publishing`: every publication includes the guide.
- `site-navigation`: the header links to the guide.

## Impact

- New development dependency `vitepress`, with its own versions of Vite and Vue. The application does not include them.
- New `doc/.vitepress/` and `pnpm-workspace.yaml`; changes to `package.json`, `pnpm-lock.yaml`, `.gitignore`, `eslint.config.js`, `tsconfig.node.json`, `src/App.tsx`, `src/App.css`, `deploy.yml`, and the README.
- The chapters do not change. Sites managed with Bro are not affected.

## Non-goals

- Translating the guide, or publishing the specifications and the documentation for developers.
- Help inside each screen of Bro, or links from a screen to its chapter.
- Keeping the guide of earlier versions.
