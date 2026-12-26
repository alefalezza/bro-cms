# Proposal

## Why

Every Bro Page is at the first level of the Site: `/servizi/` is possible, `/servizi/consulenza/` is not. Sites organized in sections cannot be managed, and the Page list becomes long and flat. Menus can already be nested, but only through arrow buttons that move one item one step at a time, and each Page must be added individually.

## What Changes

- Let a Page have a parent, so that its address contains the parent's address, at any depth.
- Show Pages as a tree that can be collapsed, and create a subpage directly from its parent.
- Change the parent or the address of a Page together with all its subpages, updating menus and redirects.
- Show menus as a tree with items that can be collapsed and dragged, while keeping the buttons for keyboard use.
- Add several Pages to a menu at once, keeping their hierarchy.
- Update the Bro adapter in Sites already active when the first subpage is published.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `page-editing`: Page tree, parent choice, and moves with subpages.
- `menu-editing`: tree display, dragging, and adding Pages with their hierarchy.
- `cms-content-data`: a slug can contain several segments.
- `astro-adapter`: nested addresses, and update of the installed adapter.
- `content-publishing`: a commit can update the adapter.

## Impact

- Affects the content workspace, draft store, GitHub reading of Pages, Page and Menu screens, preview, and the installed files `bro/astro/content.ts` and `bro/astro/contract.ts`.
- Existing Pages, menus, and addresses stay valid without migration.
- No new dependency, permission, or change to the Astro route of the Site.
- Depends on `page-redirects`, which must be implemented and archived first: moving a section changes many addresses, and each needs its redirect.

## Non-goals

Menus that follow the Page tree automatically, a manual order of Pages (order belongs to menus), breadcrumbs, access rules by section, moving developer pages, and dragging Pages in the tree, because it would change public addresses by accident.
