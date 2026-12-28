# Design

## Context

- A `markdown` field is a string in the JSON of the Page. `site/bro/astro/markdown.ts` converts it with a copy of `marked` 18 included in every Site: GitHub Flavored Markdown, HTML included.
- Developers can write these texts by hand, with anything that `marked` accepts.
- `MarkdownInput` is a `textarea` with five buttons that insert symbols.
- `FieldList` is controlled by its parent. In `ListField` the items have their index as key, so after a move the same input receives another text.
- `longtext` fields are shown as they are by the components of the Sites. The CMS follows the type declared by each Site, so the definitions and components installed from now on use `markdown` for every multiline text, while Sites already activated do not change by themselves.
- A text in a list, such as a card, has a shorter field: 4 lines instead of 8, growing with its content.

## Goals / Non-Goals

**Goals:** the string stays the only source of truth; what was written by others survives; the buttons and styles are those of Bro.

**Non-Goals:** a new format, a change to the adapter, collaborative editing.

## Decisions

### Milkdown

Editors were compared by converting 36 texts to their model and back, then comparing the HTML that the `marked` of the Sites generates before and after.

| | Milkdown 7.28 (`@milkdown/kit`) | Tiptap 3.35 with its Markdown extension |
| --- | --- | --- |
| Same HTML | 34 of 36 | 27 of 36 |
| Differences | Order of bold and link, `&copy;` written as © | **Tables deleted, images reduced to their text, HTML removed**, task lists and spaced lists changed |
| Typed "2024. Anno", "# a", "- a" | Escaped, stay text | Become lists and headings on the Site |
| Compressed size | 152 KB | 147 KB, without tables |
| License | MIT | MIT |

Both are based on ProseMirror. Milkdown converts with remark, which treats Markdown as its own format and not as an export. Tiptap could be extended for tables and images, but the characters that change meaning would remain our problem.

Not measured, and discarded for these reasons:

- *Milkdown Crepe* and *MDXEditor*: complete interfaces, with their own menus and styles beside those of Bro.
- *Lexical*: its Markdown covers a list of patterns chosen by the application, so everything else would have to be written.
- *CodeMirror*: colors the symbols but does not hide them.

Version 7.27.0 is installed, because the later ones were less than a day or two old and pnpm accepts very recent packages only as exceptions.

`@milkdown/kit` is used without its React component: one effect creates the editor and destroys it, and the buttons are those of Bro.

### Choosing the mode

```mermaid
flowchart TD
  T[Text of the field] --> L{Editor loaded?}
  L -->|not yet, or failed| M[Markdown mode]
  L -->|yes| H{Contains HTML?}
  H -->|yes| X[Markdown mode, with explanation]
  H -->|no| R{Same HTML after conversion there and back?}
  R -->|no| X
  R -->|yes| P{Chosen by the User?}
  P -->|Markdown| M
  P -->|otherwise| V[Visual mode]
```

The check uses the same `marked` as the Sites, imported from `site/bro/astro/vendor/`:

```ts
/** Whether the visual editor can keep the text as the Site shows it today. */
export function isPreserved(markdown: string, convert: (markdown: string) => string): boolean {
  const hasHtml = /* a token of type `html`, other than <br>, in marked.lexer(markdown) */
  return !hasHtml && sameHtml(marked.parse(markdown), marked.parse(convert(markdown)))
}
```

`sameHtml` compares parsed documents without the spaces between blocks, so `&copy;` and © are equal. The two texts of the comparison that differ only in the order of bold and link open in Markdown mode, which is safe and rare.

HTML is excluded even though Milkdown keeps it: in the trial, text pasted after a `<div>` was attached to it and the heading was lost.

The mode is decided when the field opens and when the text changes from outside, not while typing: in Markdown mode, a pause in the typing only updates the explanation and the button that returns to the visual editor. The choice of the User lasts until the section is closed.

### Text in, text out

```mermaid
sequenceDiagram
  participant F as FieldList
  participant E as VisualEditor
  participant P as ProseMirror
  F->>E: value
  E->>P: parse once
  Note over E,F: opening sends nothing
  P->>E: transaction that changes the document
  E->>E: serialize, remember as last sent
  E->>F: onChange(markdown)
  F->>E: value, equal to the last sent: ignored
  F->>E: another value (item moved, change discarded)
  Note over E,P: a new editor, with an empty history
```

- The `listener` plugin of Milkdown is not used: it waits 200 ms before reporting a change, so the last letters would be lost when the User leaves at once. A small ProseMirror plugin serializes at every change.
- `remarkPreserveEmptyLinePlugin` is removed from the preset: it writes `<br />` in the file for every empty line. Empty paragraphs are dropped instead, as Markdown does.
- The final line break is removed, and an empty document becomes `''`, so that `FieldList` treats the field as missing.
- Lists use `-` and dividers `---`, as in the guide.

- `preserveSourceCtx` is active: the blocks that were not touched are written exactly as they were, and undoing everything gives the original text. Only the symbols of an edited block can change, for example `* a`.
- A text replaced from outside creates another editor, through its `key`, instead of changing the document of the existing one.
- The rules that turn typed symbols into formats are left out, because "2024. " would start a list. For the same reason, text pasted without formats is not read as Markdown.
- Tab leaves the editor. Nested lists have two buttons, besides Ctrl+] and Ctrl+[, which an Italian keyboard can write only together with AltGr.
- A document with only the symbols of a format, such as an empty heading, is an empty text, so that a required field is not considered filled.
- A table whose rows have different lengths opens in Markdown mode: the first edit would complete it, and could show cells that the Site hides.

### Buttons and links

| Button | Icon | Markdown |
| --- | --- | --- |
| Grassetto, Corsivo | `Bold`, `Italic` | `**`, `*` |
| Titolo, Sottotitolo | `Heading2`, `Heading3` | `##`, `###` |
| Elenco, Elenco numerato | `List`, `ListOrdered` | `-`, `1.` |
| Riduci rientro, Aumenta rientro | `ListIndentDecrease`, `ListIndentIncrease` | Spaces before `-` |
| Citazione | `Quote` | `>` |
| Collegamento | `Link` | `[testo](indirizzo)` |
| Annulla, Ripeti | `Undo2`, `Redo2` | |
| Markdown | `Code` | Changes the mode |

The first level heading is not offered, because the title of the Page is one. An existing one is kept.

A button that has no effect at the cursor, such as **Titolo** in a list, appears unavailable but stays reachable with the arrow keys.

With thirteen functions, the buttons show only the icon, with name and tooltip, except **Markdown**. They keep the toolbar at the top while a long text scrolls, as `visual-style` requires, and move with the arrow keys as one stop of Tab.

**Collegamento** opens a row below the toolbar, with the existing `AddressInput`, **Applica**, **Togli collegamento** when there is one, and **Chiudi**, because **Annulla** is already the button that undoes a change. It is not a dialog, so the text stays visible, and it closes when the User returns to the text.

### Pasted text

ProseMirror already discards what its schema does not have: styles, scripts, and classes. `transformPasted` also removes images, because a pasted one would be a link to another server or megabytes of `data:` in the file of the Page. HTML nodes are removed for the same reason as above. What was copied or cut inside Bro is recognized by its content and keeps everything, so that moving a paragraph does not delete the image or the code of a developer.

In Markdown a cell of a table is one line, so the paragraphs and lists of a pasted cell are joined with a space, and a merged cell leaves empty ones in the places it covered.

### Loading

`VisualEditor` is loaded with `import()` at the first formatted text. Meanwhile the field shows the text in Markdown mode, read-only, so that nothing typed is lost in the change; if the cursor was there, it moves to the editor. If loading fails, the field stays in Markdown mode and can be edited.

### Tests

jsdom does not have a real selection, so typing is checked in a browser. Tests cover `isPreserved` and the conversion with the texts of the comparison, and the component for what does not need typing: no change on opening, buttons applied to a selection set by the test, mode chosen for HTML, switch of the mode, text replaced from outside.

## Verified

Before the implementation, with Milkdown 7.28.1 in Node.js with jsdom, and in Chrome: the results of the table.

With the implementation and Milkdown 7.27.0, in Chrome at 320, 768, and 1280 pixels: typing with buttons and shortcuts; symbols that stay text; paste from the HTML of Word and of Google Docs, reproduced by a script; cut and paste with an image; links; selection kept after a button; last words typed before leaving; Tab and the arrow keys; no horizontal scrolling, and the toolbar in view in a long text. Milkdown is in a file of its own, 150 KB compressed, and the main file grows by 3 KB.

The same actions were repeated in Firefox 162.

Not verified: a real clipboard of Word, Safari, telephones and their keyboards, and screen readers.

## Risks / Trade-offs

- [Milkdown changes or is abandoned] → Texts are plain Markdown and the Markdown mode does not depend on it: the editor can be replaced without touching the Sites.
- [Editing on telephones is a known weak point of this kind of editor] → A task checks Android and iPhone; the Markdown mode remains available.
- [A space at the end of a bold text is written as `&#xA0;`] → It is visible only in the file; the spaces at the edges of a format are moved outside before writing.
- [Some adjacent bold and italic words, mostly with punctuation at their edges, are shown by `marked` with an asterisk] → Rare: 8 of 1,500 texts pasted at random. The preview shows it.
- [A repository with its own `bro/sections.json` but without the components of Bro would show its plain texts as Markdown] → Activation keeps the existing file; rare, and the preview shows it.
- [A Site could have another version of `marked`] → The adapter is updated by Bro, and the texts use only common syntax.
- [`make-bro-installable` stores all files offline] → About 0.5 MB more in its copy, 150 KB compressed.

## Migration Plan

No migration. To go back, restore the previous `MarkdownInput`: the texts written meanwhile are normal Markdown.
