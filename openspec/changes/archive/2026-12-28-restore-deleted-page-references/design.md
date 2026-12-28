# Design

## Decisions

- **Restore from GitHub, not from a record of the deletion.** Discarding means returning to what is published, so the published menus and redirects, adjusted for the Pages still moved or deleted, say what to add back. Nothing has to be stored at deletion time, and it works after a reload.
- **Add only what is missing.** Other unpublished edits of menus and redirects are kept. An item returns below its parent, after the sibling that preceded it, and takes back the children that the deletion moved up.
- **Remember a deletion hidden by a later draft.** A Page deleted and then created again at the same address looks modified. Deleting a published Page marks the draft of its published file with `wasDeleted`, which later content keeps, so that discarding it restores the references too. A file emptied by a move is not marked.

## Limits

- Items and redirects that were never published cannot be restored.
- A published item or redirect to that Page that the User removed by hand before discarding also returns, as part of the published version.
- A deletion saved before this change and then followed by a new Page at the same address has no `wasDeleted`.
- A Page deleted and created again with exactly the published content leaves no draft to discard: its menu items come back only by discarding the changes to menus and redirects.
- A second tab that still shows a Page deleted elsewhere can save it again without `wasDeleted`; this overwrite of the deletion already happened before this change.
