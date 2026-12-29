# formatted-text Specification

## Purpose

Let Users format the texts of a Page by seeing the result, without knowing Markdown and without damaging what others have written.

## Requirements

### Requirement: Visual editing
Fields for formatted text SHALL show the text with its formatting, without the symbols of Markdown. Labeled buttons SHALL offer bold, italic, heading, subheading, bulleted list, numbered list, points inside other points, quote, link, undo, and redo, and SHALL show which formats are active at the cursor. The usual keyboard shortcuts for bold, italic, undo, and redo SHALL work.

#### Scenario: Bold
- **WHEN** the User selects a word and presses "Grassetto"
- **THEN** the word appears in bold, the button appears active, and no symbol is visible

#### Scenario: Symbols typed as text
- **WHEN** the User writes "5 * 3" or "<b>" in a sentence
- **THEN** the published Site shows exactly those characters

#### Scenario: Last words before leaving
- **WHEN** the User types and immediately opens another section of the Site
- **THEN** everything typed is among the unpublished changes

### Requirement: Preservation of existing texts
Opening a text SHALL NOT change it. After an edit, the parts that the User did not touch SHALL look the same on the published Site. When the visual editor cannot guarantee this, the text SHALL open in Markdown mode with an explanation.

#### Scenario: Text only read
- **WHEN** the User opens and closes a section without editing it
- **THEN** no unpublished change appears

#### Scenario: Table written by a developer
- **WHEN** the User corrects a word in a text that also contains a table
- **THEN** the table is still there, with the same contents

#### Scenario: Text with HTML
- **WHEN** a text contains HTML elements
- **THEN** it opens in Markdown mode, which explains why, and the elements are visible as they were written

### Requirement: Markdown mode
The User SHALL be able to switch between visual editing and the Markdown text. Switching SHALL NOT change the text. The visual mode SHALL NOT be offered while the text cannot be preserved. If the visual editor cannot be loaded, the Markdown mode SHALL be used.

#### Scenario: Switch without editing
- **WHEN** the User opens the Markdown mode and returns without editing
- **THEN** no unpublished change appears

#### Scenario: Editor not available
- **WHEN** the visual editor cannot be downloaded
- **THEN** the text can still be edited in Markdown mode

### Requirement: Links in the text
"Collegamento" SHALL ask for the address, suggesting the Pages of the Site as link fields do, and SHALL apply it to the selected text. With the cursor in a link, it SHALL allow the User to change or remove the address. Without a selection, the address SHALL become a link with the title of the chosen Page, or with the address itself.

#### Scenario: Link to a Page
- **WHEN** the User selects some words, presses "Collegamento", and chooses the Page "Contatti"
- **THEN** the words lead to the address of that Page

#### Scenario: Link removed
- **WHEN** the User removes the link at the cursor
- **THEN** the words stay in the text without a link

### Requirement: Pasted text
Pasted text SHALL keep only the formats that the buttons offer, and tables. Colors, typefaces, sizes, scripts, and images SHALL be removed.

#### Scenario: Text from Word
- **WHEN** the User pastes a heading, a bold word, and a list copied from a word processor
- **THEN** they appear as a heading, bold, and a list, in the style of the Site

#### Scenario: Table with merged cells or several paragraphs in a cell
- **WHEN** the User pastes it from a word processor
- **THEN** every text stays in its column, and each cell is one line

#### Scenario: Text moved between fields
- **WHEN** the User cuts a text in a field of Bro and pastes it into another one
- **THEN** it keeps everything it contained

#### Scenario: Image pasted
- **WHEN** the User pastes a text that contains an image
- **THEN** the text is inserted without the image

### Requirement: Accessible editing
The editor SHALL have the name of its field and report its problem to assistive technologies. Every function SHALL be usable with only the keyboard, and Tab SHALL leave the editor. The toolbar SHALL be usable at a width of 320 pixels without horizontal scrolling.

#### Scenario: Required text missing
- **WHEN** the User deletes all the text of a required field, also when an empty heading or list is left
- **THEN** the field is marked as wrong and its message is announced, as in the other fields
