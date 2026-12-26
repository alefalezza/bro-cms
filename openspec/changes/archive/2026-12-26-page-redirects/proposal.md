# Proposal

## Why

Changing the address of a published Page breaks every link to it outside the Site: search results, bookmarks, printed material, and other websites. Bro warns about this but offers no remedy. Content managers also need redirects that no Page change creates, for example after moving from an older website.

## What Changes

- When the address of a published Page changes, automatically redirect the old address to the Page.
- Keep redirects correct when Pages move again or are deleted, as already happens for menus.
- Add a **Redirect** section to the Site sidebar, where the User can see all redirects, create them by hand, change them, and delete them.
- Store redirects in `bro/redirects.json`, a path reserved until now, and publish them with the other changes in the same commit.
- Turn redirects into static pages during the Astro build, without changing the project's configuration or dependencies.
- Add the files that do this to new Sites at activation, and to Sites already active with the first publication of a redirect.

## Capabilities

### New Capabilities

- `redirect-management`: redirect data, automatic creation, and the tool to manage redirects.

### Modified Capabilities

- `page-editing`: changing or deleting a Page also updates redirects.
- `astro-adapter`: redirects become static pages; pages always take precedence.
- `bro-repository-layout`: `bro/redirects.json` is in use, and missing adapter files can be added later.
- `content-publishing`: a commit can include redirects and the files that support them.
- `site-navigation`: the sidebar includes Redirect and its number of problems.

## Impact

- Affects the content workspace and view, the content screens, the activation plan, and the files installed in Sites (`site/`).
- Adds four files to each Site. No existing file of a Site is modified.
- No new permission, dependency, or GitHub request.

## Non-goals

HTTP status codes and server rules such as `.htaccess`, patterns that match many addresses, addresses with a query string, importing redirects from a file, proposing a destination when a Page is deleted, following redirects inside the Page preview, and correcting addresses written in Page text.
