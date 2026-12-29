# Tasks

## 1. Conversion

- [x] 1.1 Add `@milkdown/kit` and the configuration of its schema and Markdown: no `<br />` for empty lines, `-` for lists, `---` for dividers, spaces outside the formats. Verify with tests that the texts of the design keep the same HTML with the `marked` of the Sites, tables and images included, and that typed characters such as `2024.`, `# a`, `5 * 3`, and `<b>` stay text.
- [x] 1.2 Add `isPreserved`. Verify with tests that texts with HTML and texts that would change are refused, and that `&copy;` and `<br>` are accepted.

## 2. Editor

- [x] 2.1 Add `VisualEditor` with the synchronous report of changes and the replacement of the text from outside. Verify with tests that opening reports nothing, that an edit reports the whole Markdown at once, that an empty text removes the field, and that moving an item of a list shows the right text.
- [x] 2.2 Load it on demand in `MarkdownInput`, with the choice and the switch of the mode. Verify with tests: text with HTML, switch without changes, editor that cannot be loaded. Verify in the build that Milkdown is in a file of its own.
- [x] 2.3 Add the toolbar with active formats, shortcuts, and arrow keys. Verify with tests the Markdown produced by each button, and in a browser the focus and the selection after pressing it.
- [x] 2.4 Add the row for links with the suggestions of the Pages. Verify with tests: applied to a selection, inserted without one, changed, removed, cancelled.
- [x] 2.5 Clean the pasted text. Verify with a test for images and HTML, and in a browser by pasting from a word processor and from a website.

## 3. Appearance and documentation

- [x] 3.1 Style the editor like the other fields: gray, white with a green outline when focused, red when wrong, at least eight lines, or four in a list, growing with the text. Verify in a browser at 320, 768, and 1280 pixels, with the toolbar in view in a long text, forced colors, and headings, lists, quotes, and tables that can be told apart.
- [x] 3.2 Rewrite "Formattare il testo" in chapter 5 of the guide: buttons first, Markdown as an alternative, and what happens to pasted text. Verify with `pnpm guide:build`.
- [x] 3.3 Use formatted text for the subtitle of the hero, the text of the cards, and the text of the call to action, in the installed definitions and components. Verify with a test that renders all the sections, and explain in the guide how to do it in a Site already activated.

## 4. Checks

- [x] 4.1 Run tests, lint, and both builds, and validate the change with OpenSpec.
- [x] 4.2 In Chrome, Firefox, and on a telephone, with Italian accents and automatic corrections: write a text with every format, paste, undo, close the section at once after typing, publish on a test Site, and compare the Page with the editor.
- [x] 4.3 Use the editor with only the keyboard and with a screen reader.
- [x] 4.4 Run a complete code review with a sub-agent and resolve its findings.
