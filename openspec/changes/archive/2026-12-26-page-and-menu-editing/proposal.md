# Proposal

## Why

Bro can set up a Site but cannot manage its content. Content managers need to create and edit Pages and Menus, upload images, and publish, without seeing JSON or Git.

## What Changes

- Add three areas to a configured Site: Pages, Menus, and Publishing.
- Create, edit, readdress, and delete Pages through forms generated from the Site's section definitions.
- Upload images and reuse existing ones.
- Create menus and edit nested items that link to Bro Pages, developer pages, or external addresses.
- Keep changes as drafts in the browser until the User publishes them in one commit.
- Detect changes made on GitHub to the same files and let the User decide which version to keep.
- Show the result of the GitHub Actions run after publishing, and allow a failed run to be restarted.
- Preserve drafts when a token expires; warn before an explicit logout discards them.

## Capabilities

### New Capabilities

- `page-editing`: Page list, section forms, and images.
- `menu-editing`: Menu structure and destinations.
- `content-publishing`: drafts, conflicts, commit, and deployment result.

### Modified Capabilities

- `github-authentication`: drafts survive a rejected token.

## Impact

Extends the Worker, GitHub adapter, and site page. Uses IndexedDB for drafts. The installed adapter keeps the same behavior, so activated Sites need no update.

## Non-goals

Visual composition, rendered page preview, Git draft branches, simultaneous editing, FTP publishing, deletion of unused images, and automatic correction of addresses written inside Page text.
