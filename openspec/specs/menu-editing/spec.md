# menu-editing Specification

## Purpose

Let content managers maintain the menus displayed by the Site.

## Requirements

### Requirement: Menu management
The system SHALL list the Site's menus and let the User create a menu, with a name unique within its language, or delete one after confirmation.

#### Scenario: Site without menus
- **WHEN** the Site has no menu
- **THEN** the system proposes creating `main`, the menu displayed by the default Bro layout

#### Scenario: Name used in another language
- **WHEN** the default language has a menu named `main` and the User creates `main` in English
- **THEN** the menu is created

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

### Requirement: Menus by language
When the Site has languages, the system SHALL show the menus of one language at a time and let the User choose the language. When a language lacks a menu that the default language has, the system SHALL say that visitors see the one of the default language, and SHALL offer to create it empty or from that one. In a menu created from another, each item that opens a translated Page SHALL open the translation, and its label SHALL become the title of the translation if it was the title of the original. Every other item SHALL be copied unchanged.

#### Scenario: Menu created from the default language
- **WHEN** the Italian menu has the item "Chi siamo", equal to the title of its Page, and the User creates the English menu from it
- **THEN** the English menu has the item "About us", which opens `/en/about-us/`

#### Scenario: Page without translation
- **WHEN** an item of the copied menu opens a Page without an English translation
- **THEN** the new item has the same label and opens the same Page

#### Scenario: Menu of a language no longer in use
- **WHEN** a menu has a language that is not among those of the Site
- **THEN** the system shows it as not in use and the User can delete it

#### Scenario: Languages turned off
- **WHEN** languages are off and the file has a menu `main` without a language and one in English
- **THEN** the system shows the second as not in use, distinct from the main menu, and lets the User only delete it

#### Scenario: Deletion of a Page discarded
- **WHEN** the menu `main` exists in two languages and the User discards the deletion of an English Page that was in the English one
- **THEN** its item returns to the English menu and the other menu is unchanged
