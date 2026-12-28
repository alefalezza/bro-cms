# Spec Delta

## ADDED Requirements

### Requirement: Language of a Page
When a Site has languages, a Page whose first slug segment is the code of a language other than the default SHALL belong to that language, and every other Page SHALL belong to the default language. The Page whose slug is only that code SHALL be the home of the language; `index` SHALL be the home of the default language.

#### Scenario: Page of another language
- **WHEN** English is among the other languages and `/bro/pages/en/about.json` exists
- **THEN** the Page is English and its address is `/en/about/`

#### Scenario: Home of another language
- **WHEN** `/bro/pages/en.json` exists in the same Site
- **THEN** it is the English home

#### Scenario: Segment that is not a language of the Site
- **WHEN** `/bro/pages/fr/bonjour.json` exists and French is not among the languages
- **THEN** the Page belongs to the default language

### Requirement: Translation group
A Page MAY contain a `translationGroup`, a non-empty string. Pages of different languages with the same value SHALL be translations of each other. When a Site has languages, two Pages of the same language with the same value SHALL be invalid. When it has none, the property SHALL be preserved and ignored.

#### Scenario: Page file copied by a developer
- **WHEN** two Italian Pages have the same group in a Site with languages
- **THEN** the system identifies both Pages and refuses to publish

#### Scenario: Site with one language
- **WHEN** two Pages have the same group and the Site has no languages
- **THEN** the content is valid

## MODIFIED Requirements

### Requirement: Menu format
The system SHALL store menus as a JSON array at `/bro/navigation.json`. Each menu SHALL contain a non-empty `name` and a `pageTree` array, and MAY contain the code of its `language`; without it, the menu SHALL belong to the default language. The name SHALL be unique among menus of the same language. When the Site has no languages, menus with a `language` SHALL be preserved and SHALL NOT be shown to visitors. Each node SHALL contain a non-empty `label`, a `children` array of nodes, and exactly one destination: `slug`, naming an existing Bro Page, or `url`, containing an absolute HTTP(S) URL or a site-relative path starting with one `/`. Additional properties SHALL be preserved recursively.

#### Scenario: Link to a developer page
- **WHEN** a menu node has the URL `/contatti/`
- **THEN** the node is valid even though no Bro Page has that slug

#### Scenario: Unknown Bro Page
- **WHEN** a node's `slug` does not name an existing Bro Page
- **THEN** the system rejects the navigation data

#### Scenario: Invalid destination
- **WHEN** a node has both destinations, neither destination, or a URL starting with `//`
- **THEN** the system rejects the navigation data

#### Scenario: Same name in two languages
- **WHEN** a menu `main` has no language and another menu `main` has the language `en`
- **THEN** both are valid

#### Scenario: Default language written in a menu
- **WHEN** the default language is Italian, and of two menus named `main` one has the language `it` and the other has none
- **THEN** the system rejects the navigation data

#### Scenario: Same name in one language
- **WHEN** two menus named `main` have the same language, or both have none
- **THEN** the system rejects the navigation data
