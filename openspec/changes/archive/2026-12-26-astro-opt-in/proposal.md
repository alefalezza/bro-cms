# Proposal

## Why

Bro must support standard Astro projects, including existing ones, without taking ownership of them. Before this change, a configured repository contains only `bro/config.json`: nothing turns Bro data into pages, and an initialized Site does not satisfy the content contract.

## What Changes

- Activate Bro on an existing Astro project by adding files only, after a preview and in one commit.
- Create a complete, valid Astro Site when the repository is empty.
- Install an adapter that turns Bro JSON into standard Astro pages during `astro dev` and `astro build`.
- Structure each Page as named areas containing an ordered list of typed sections.
- Let developers declare section types and render them with ordinary Astro components.
- **BREAKING**: remove the separate page index `bro/pages.json`.
- Let menus link to pages written by developers.

## Capabilities

### New Capabilities

- `site-activation`: opt-in for existing Astro projects and creation of new Sites.
- `astro-adapter`: build-time transformation from Bro data to Astro.

### Modified Capabilities

- `cms-content-data`: section-based Pages, no index, optional files, site-relative menu links.
- `bro-repository-layout`: new paths and file ownership.
- `repository-initialization`: replaced by `site-activation`.
- `repository-selection`: recognition of incomplete Sites.

## Impact

Replaces the unused content parser, extends the GitHub adapter with single-commit writes, and adds installable site files to the CMS bundle. No published Site uses the removed format.

## Non-goals

Page and Menu editors, visual composition, live preview, FTP publishing, draft branches, internationalization, redirects, and frameworks other than Astro.
