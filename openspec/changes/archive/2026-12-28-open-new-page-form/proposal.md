# Proposal

## Why

The form of a new Page opens above the list of Pages, which stays below it. The list distracts from the form and is not needed to fill it in.

## What Changes

- Open the form of a new Page in a screen of its own, with its own address, without the list or the choice of the language.
- Use the same screen for "Aggiungi sottopagina" and for the missing Page of a segment, with the position already proposed.
- Return to the list, in the same language, when the User cancels.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-editing`: the creation of a Page has its own screen.

## Impact

- `PageList.tsx`, `ContentArea.tsx`, and the new `NewPage.tsx` and `newPagePath.ts`.
- No change to the rules on addresses or to the files of the Site.

## Non-goals

- The form of a translation, which stays inside the editor of the original Page.
