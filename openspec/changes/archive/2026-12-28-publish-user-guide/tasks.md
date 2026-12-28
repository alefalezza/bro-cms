# Tasks

## 1. Guide website

- [x] 1.1 Add `vitepress` 1.6.4 and `pnpm-workspace.yaml` with the refused script of `esbuild`. Verify that a clean copy installs with `--frozen-lockfile` and that the versions used by Bro do not change.
- [x] 1.2 Add `doc/.vitepress/config.ts`: index, headings like GitHub, chapters read from the files, local search, Italian labels, link to Bro, and logo and colors of Bro. Add the scripts `guide` and `guide:build`, and ignore the cache of VitePress in Git and in lint. Verify in a browser the index, a chapter, search, and the dark theme, at 320 and 1280 pixels and with the keyboard.
- [x] 1.3 Add the check of the links at the end of `guide:build`. Verify that it passes, and that it fails and names the link when a heading is renamed or a chapter is missing.

## 2. Publication and link

- [x] 2.1 Build the guide after Bro in `deploy.yml`. Verify that the workflow is valid YAML, that its commands succeed in a clean copy, and that Bro and the guide both work when `dist/` is served from the directory `/bro-cms/`.
- [x] 2.2 Add the icon "Guida" to the header, with tests that it is present with and without a session and opens the relative address in a new tab. Verify the header in a browser at 320, 768, and 1280 pixels, with a Site open.

## 3. Documentation and checks

- [x] 3.1 Describe the commands and the address of the guide in the README, and mention the website and its checks where `CONTEXT.md` or `AGENTS.md` need it.
- [x] 3.2 Run tests, lint, and both builds, and validate the change with OpenSpec.
- [x] 3.3 Run a complete code review with a sub-agent and resolve its findings.
- [x] 3.4 After the publication, open the guide from Bro online, reload a chapter, and search for a word.
