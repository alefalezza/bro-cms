# Spec Delta

## Purpose

Let content managers maintain the menus displayed by the Site.

## ADDED Requirements

### Requirement: Menu management
The system SHALL list the Site's menus and let the User create a uniquely named menu or delete one after confirmation.

#### Scenario: Site without menus
- **WHEN** the Site has no menu
- **THEN** the system proposes creating `main`, the menu displayed by the default Bro layout

### Requirement: Menu item editing
The system SHALL let the User add, rename, reorder, nest, unnest, and delete items. Each item SHALL link to a Bro Page or to another address, with developer page addresses offered as suggestions.

#### Scenario: Nested item
- **WHEN** the User nests an item
- **THEN** it becomes the last child of the preceding item and keeps its own children

#### Scenario: Incomplete item
- **WHEN** an item has no label or valid destination
- **THEN** the draft is saved, the item is marked, and publishing is unavailable
