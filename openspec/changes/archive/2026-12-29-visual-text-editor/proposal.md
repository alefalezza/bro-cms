# Proposal

## Why

Formatted texts are written as Markdown symbols in a plain field: a button inserts `**testo**`, and the User has to imagine the result or look for it in the preview. The people Bro is made for expect to see bold as bold, as in a word processor.

## What Changes

- Replace the field of `markdown` type with a visual editor based on Milkdown, an existing open source editor, with the appearance and the buttons of Bro.
- Add subheadings, numbered lists, quotes, undo, and redo to the buttons, and show which formats are active at the cursor.
- Ask for the address of a link in a field that suggests the Pages of the Site, instead of writing `/indirizzo/` in the text.
- Clean what is pasted from Word or from a website, keeping only the formats that Bro supports.
- Keep the current field as **Markdown** mode, for those who prefer it and for texts that the visual editor could not keep unchanged, such as those with HTML.

- Use formatted text also for the subtitle of the hero, the text of the cards, and the text of the call to action, in the definitions and components that Bro installs.

Pages still contain Markdown. Sites already activated keep their own definitions and components, so there these three fields stay plain until a developer changes them, as the guide explains.

## Capabilities

### New Capabilities

- `formatted-text`: visual editing of formatted texts, their preservation, links, pasted text, and the Markdown mode.

### Modified Capabilities

- `cms-content-data`: states which format the `markdown` fields contain, until now only implied by the adapter, and which installed fields use it.

## Impact

- `src/components/content/MarkdownInput.tsx`, a new lazily loaded component, `App.css`, and chapter 5 of the guide.
- New dependency `@milkdown/kit` (MIT license), about 150 KB compressed, downloaded only when a formatted text is opened.
- `site/bro/sections.json` and the components `hero`, `cards`, and `call-to-action`, for Sites activated from now on.
- No change to the adapter, to the Pages already written, or to the preview.

## Non-goals

- Formatting in `longtext` fields: the components that use them show plain text, so a formatted text would appear with its symbols. The type stays available to developers.
- Changing the definitions and components of Sites already activated: they belong to their developers.
- Creating tables, or inserting images into a text: existing ones are kept. Images have their own sections.
- Colors, sizes, and alignment, which Markdown does not have and which belong to the design of the Site.
