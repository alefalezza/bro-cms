# visual-style Delta

## MODIFIED Requirements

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
