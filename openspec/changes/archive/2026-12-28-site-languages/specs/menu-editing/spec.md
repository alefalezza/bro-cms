# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Menu management
The system SHALL list the Site's menus and let the User create a menu, with a name unique within its language, or delete one after confirmation.

#### Scenario: Site without menus
- **WHEN** the Site has no menu
- **THEN** the system proposes creating `main`, the menu displayed by the default Bro layout

#### Scenario: Name used in another language
- **WHEN** the default language has a menu named `main` and the User creates `main` in English
- **THEN** the menu is created
