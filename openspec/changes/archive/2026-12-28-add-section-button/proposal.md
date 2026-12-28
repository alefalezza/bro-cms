# Proposal

## Why

Below the sections of a Page there is always an empty menu, which looks like a field to fill in and not like an action.

## What Changes

- Show a button as wide as the content, "Aggiungi una sezione". The menu with the types appears only after pressing it.
- After the choice, open the new section and move the keyboard focus to it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-editing`: how a section is added.

## Impact

- `SectionList.tsx`, `App.css`, and chapter 5 of the guide.
