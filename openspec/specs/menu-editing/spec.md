# menu-editing Specification

## Purpose

Let content managers maintain the menus displayed by the Site.

## Requirements

### Requirement: Menu management
The system SHALL list the Site's menus and let the User create a uniquely named menu or delete one after confirmation.

#### Scenario: Site without menus
- **WHEN** the Site has no menu
- **THEN** the system proposes creating `main`, the menu displayed by the default Bro layout

### Requirement: Menu item editing
The system SHALL show each menu as a tree whose branches can be collapsed, and SHALL let the User add an item at the end or below another item, rename, reorder, nest, unnest, and delete items. Each item SHALL link to a Bro Page or to another address, with developer page addresses offered as suggestions.

#### Scenario: Nested item
- **WHEN** the User nests an item
- **THEN** it becomes the last child of the preceding item and keeps its own children

#### Scenario: Incomplete item
- **WHEN** an item has no label or valid destination
- **THEN** the draft is saved, the item is marked, and publishing is unavailable

### Requirement: Moving items by dragging
The system SHALL let the User drag an item, with its children, before, after, or inside another item of the same menu, with a mouse or a touch screen, and SHALL show the result before release. Every such move SHALL also be possible with buttons and the keyboard, and SHALL be announced to assistive technologies.

#### Scenario: Item dragged inside another
- **WHEN** the User releases an item on the middle of another item
- **THEN** it becomes its last child and keeps its own children

#### Scenario: Item released between two others
- **WHEN** the User releases an item on the line shown between two items
- **THEN** it takes that position

#### Scenario: Item dragged into itself
- **WHEN** the User drags an item over one of its own descendants
- **THEN** no position is offered and the menu does not change

#### Scenario: Drag cancelled
- **WHEN** the User presses Escape or releases outside the menu
- **THEN** the menu does not change

#### Scenario: Keyboard only
- **WHEN** the User moves an item with the buttons
- **THEN** the focus stays on the item and its new position is announced

### Requirement: Adding Pages with their hierarchy
The system SHALL let the User choose several Bro Pages from the Page tree and add them to a menu in one step. Each chosen Page SHALL be placed below its nearest chosen ancestor. Later changes to the Page tree SHALL NOT change the structure of the menu.

#### Scenario: Section added
- **WHEN** the User chooses `/servizi/` and its two subpages
- **THEN** the menu receives one item with two children

#### Scenario: Intermediate Page excluded
- **WHEN** the User chooses `/a/` and `/a/b/c/` but not `/a/b/`
- **THEN** the item of `/a/b/c/` is directly below the item of `/a/`

#### Scenario: Page moved later
- **WHEN** a Page used in the menu gets another parent
- **THEN** its item leads to the new address and stays in the same position

### Requirement: Focus after changes
The system SHALL move keyboard focus to the first item just added, to a neighbour of an item just deleted, or, when the choice of Pages is cancelled, to the button that opened it. It SHALL announce deletions.

#### Scenario: Item deleted with the keyboard
- **WHEN** the User deletes the last of two items with the keyboard
- **THEN** the deletion is announced and the focus is on the remaining item
