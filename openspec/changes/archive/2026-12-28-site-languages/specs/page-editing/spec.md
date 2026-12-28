# Spec Delta

## ADDED Requirements

### Requirement: Pages by language
When the Site has languages, the system SHALL show the Pages of one language at a time and let the User choose the language. Each language SHALL have its own tree, with its home first and the other Pages beside it. Each Page SHALL name the languages in which its translation is missing. The chosen language SHALL still be shown after a reload.

#### Scenario: Language chosen
- **WHEN** the User chooses English
- **THEN** the list shows only English Pages, with `/en/` first and `/en/about/` at the same level

#### Scenario: Translation missing
- **WHEN** a Page has an English translation but no German one
- **THEN** the list shows that German is missing

#### Scenario: Language without Pages
- **WHEN** a language has no Page
- **THEN** the system explains how to translate an existing Page or create a new one

### Requirement: Addresses within a language
When the Site has languages, the system SHALL create a Page in the language shown, and SHALL refuse to create or move a Page to an address of another language. Only Pages of the same language SHALL be offered as parents. The home of a language other than the default SHALL keep its address.

#### Scenario: Page created in another language
- **WHEN** the User creates the Page "Contact" while English is shown
- **THEN** its address is `/en/contact/`

#### Scenario: Address reserved to a language
- **WHEN** the User creates an Italian Page with the address `en` and English is among the languages
- **THEN** the Page is not created and the reason is shown

#### Scenario: Home of a language
- **WHEN** the User opens the English home
- **THEN** its address cannot be changed and the Page can still be deleted
