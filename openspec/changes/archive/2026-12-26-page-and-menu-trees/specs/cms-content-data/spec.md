# Spec Delta

## ADDED Requirements

### Requirement: Page slug
The slug SHALL consist of one or more segments separated by `/`, each matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, and SHALL correspond to the directories below `/bro/pages/`. `index` SHALL identify the home page and SHALL NOT be a segment of a longer slug. A Page SHALL NOT require a Page at its parent address.

#### Scenario: Nested Page
- **WHEN** the file `/bro/pages/servizi/consulenza.json` is valid
- **THEN** it is the Page with slug `servizi/consulenza`

#### Scenario: Reserved segment
- **WHEN** a file is named `/bro/pages/servizi/index.json`
- **THEN** the system reports an invalid file name

## MODIFIED Requirements

### Requirement: Section-based Page format
The system SHALL store each Page at `/bro/pages/<slug>.json`. The document SHALL contain a non-empty `title`, a declared `layout`, and an `areas` object. Each area SHALL be declared by the layout and contain an ordered array of sections. Each section SHALL contain an `id` unique within the Page, a declared `type`, and values matching its fields. Additional properties SHALL be preserved recursively.

#### Scenario: Structured Page
- **WHEN** a Page contains hero, text, and cards sections in one area
- **THEN** their types, values, and order are preserved

#### Scenario: Undeclared section
- **WHEN** a Page contains an undeclared section type or area
- **THEN** the system reports the invalid value and does not discard it

#### Scenario: Page added manually
- **WHEN** a developer adds a valid Page file
- **THEN** the CMS recognizes it without changes to another file
