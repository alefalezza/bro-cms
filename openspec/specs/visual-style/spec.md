# visual-style Specification

## Purpose

Give all the screens of Bro one recognizable appearance, derived from its logo, in which actions and blocks of content are easy to tell apart.

## Requirements

### Requirement: Main color
The system SHALL use the green of the dot at the center of the Bro logo as its main color, for current sections, selections, counters, and drop positions. Links and the outline of the focused field SHALL use a darker shade of the same green. No element SHALL use blue as the main color.

#### Scenario: Current section
- **WHEN** the User opens a section of a Site
- **THEN** the sidebar marks it with green

#### Scenario: Field focused
- **WHEN** the User moves to a text field
- **THEN** its outline is green and clearly visible

### Requirement: Primary buttons
Buttons for the main action of a screen or form SHALL have no border and SHALL be filled with the main color, without gradients.

#### Scenario: Main action available
- **WHEN** a screen offers its main action, such as "Nuova pagina" or "Pubblica 2 modifiche"
- **THEN** its button is filled with the green of the logo

### Requirement: Secondary and inactive buttons
Secondary buttons and buttons that cannot be used SHALL have no border and SHALL have a solid, light background. A button that cannot be used SHALL also look different from a secondary button. Buttons that delete SHALL be secondary buttons with red text on a light red background. Icon buttons in the header and the row that opens a section of a Page SHALL show the light background only when the pointer rests on them.

#### Scenario: Secondary action
- **WHEN** a form shows "Annulla" beside its main action
- **THEN** "Annulla" has a light background and no border

#### Scenario: Main action not available
- **WHEN** the main action of a form cannot be used yet
- **THEN** its button has the light background and appears dimmed

#### Scenario: Deletion
- **WHEN** a screen offers to delete a Page or a menu
- **THEN** the button has a light red background and red text

### Requirement: Icons of buttons
Every button SHALL show an icon that represents its function, before its text when it has one. The same function SHALL have the same icon in every screen. While the User waits for GitHub or for the preparation of an image, the animated symbol of the logo SHALL replace the icon of the button that started the action. Actions that only change the drafts in the browser SHALL keep their icon.

#### Scenario: Button with text
- **WHEN** a screen shows a button with text
- **THEN** an icon appears before the text

#### Scenario: Button without text
- **WHEN** a button shows only an icon
- **THEN** its name is available to assistive technologies and when the pointer rests on it

#### Scenario: Action in progress
- **WHEN** the User starts a publication
- **THEN** the button shows the animated symbol in place of its icon

### Requirement: Separation of blocks
Lists, forms, and groups inside a screen SHALL have no background, side borders, rounded corners, or shadow. Lines above and below SHALL separate them, with one line between two consecutive blocks and enough space between each line and the content. Colored notices, error messages, and the frame of the preview SHALL keep their own background and border. The presentation of Bro is excluded: its blocks MAY have a background and rounded corners.

#### Scenario: List of Pages
- **WHEN** the User opens the list of Pages
- **THEN** one line separates each Page from the next, without boxes

#### Scenario: Consecutive blocks
- **WHEN** the Page editor shows several sections, one after the other
- **THEN** a single line separates each section from the next

#### Scenario: Nested list
- **WHEN** a Page has subpages
- **THEN** the subpages are indented and separated by lines, and no line is doubled

#### Scenario: Pointer on an item that opens
- **WHEN** the pointer or the keyboard focus is on an item that opens another screen
- **THEN** the item is highlighted

#### Scenario: Presentation
- **WHEN** a person opens the presentation of Bro
- **THEN** its reasons appear on colored blocks and its features on white blocks

### Requirement: Fields
Text fields and drop-down menus SHALL have no border and SHALL have a solid, light background, different from the one of the page and of the buttons. The focused field SHALL have a white background and a green outline. A field with a wrong value SHALL have a light red background and a red outline, also while the pointer rests on it; when it is focused, its background SHALL be white and its outline red.

#### Scenario: Field at rest
- **WHEN** a form shows a field that is not in use
- **THEN** the field has a light background and no border

#### Scenario: Field in use
- **WHEN** the User moves to a field
- **THEN** its background becomes white and a green outline surrounds it

#### Scenario: Wrong value
- **WHEN** a required field is empty
- **THEN** it is marked in red, in addition to the message that explains the problem

### Requirement: Height of long texts
Fields for long texts SHALL show at least five lines, or twelve when they have formatting buttons, and SHALL grow and shrink with their content until the User resizes them by hand, so that the whole text is visible without scrolling inside the field. The formatting buttons SHALL stay in view while the User moves through a long text. In a browser that cannot adapt the height, the field SHALL keep its initial height and scroll.

#### Scenario: Long text opened
- **WHEN** the User opens a section whose text has forty lines
- **THEN** the field shows all of them

#### Scenario: Text added
- **WHEN** the User writes beyond the last visible line
- **THEN** the field becomes taller

### Requirement: Legibility
Text SHALL have a contrast of at least 4.5 to 1 with its background. Icons of buttons and the outline of the focused element SHALL have a contrast of at least 3 to 1. Buttons that cannot be used are excluded.

#### Scenario: Text on the main color
- **WHEN** a primary button is shown, also under the pointer
- **THEN** its text is dark and legible over the green

#### Scenario: Focus with the keyboard
- **WHEN** the User reaches a button without a border with the keyboard
- **THEN** a visible outline shows which button has the focus
