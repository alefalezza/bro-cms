# Proposal

## Why

Deleting a Page also removes its menu items and the redirects that lead to it, but discarding the deletion brings back only the Page: publishing then ships menus without it. The message for an invalid old address says to write what follows the domain, which is wrong for a Site published in a folder.

## What Changes

- Discarding the deletion of a published Page also restores its published menu items and redirects, keeping the other unpublished changes to menus and redirects.
- The message for an invalid old address refers to the address of the Site, not to the domain.
- The user guide describes the new behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `content-publishing`: what returns when a deletion is discarded.
- `redirect-management`: the explanation of an invalid old address.

## Impact

- `src/content/` (workspace, menus, drafts) and one message in `src/components/content/`.
- Drafts gain an optional property; drafts saved earlier stay valid.
