# cms-content-data Specification

## Purpose

Define portable, validated JSON contracts for Bro CMS page content and navigation stored directly in a managed repository.

## Requirements

### Requirement: Optional content files
A missing or empty `/bro/pages/` directory SHALL mean zero Pages. A missing `/bro/navigation.json` SHALL mean zero Menus.

#### Scenario: Newly configured Site
- **WHEN** a configured Site contains no content files
- **THEN** its content is valid

### Requirement: Section definitions
`/bro/sections.json` SHALL declare layouts with their named areas, and section types with their labels and fields. A field SHALL have a unique name within its section, a label, and one of these types: `text`, `longtext`, `markdown`, `image`, `link`, `boolean`, `select`, `list`. A `list` SHALL NOT contain another `list`.

#### Scenario: Developer adds a section type
- **WHEN** a developer declares a valid section type and its Astro component
- **THEN** the CMS can offer that type without a CMS update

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

### Requirement: Page slug
The slug SHALL consist of one or more segments separated by `/`, each matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, and SHALL correspond to the directories below `/bro/pages/`. `index` SHALL identify the home page and SHALL NOT be a segment of a longer slug. A Page SHALL NOT require a Page at its parent address.

#### Scenario: Nested Page
- **WHEN** the file `/bro/pages/servizi/consulenza.json` is valid
- **THEN** it is the Page with slug `servizi/consulenza`

#### Scenario: Reserved segment
- **WHEN** a file is named `/bro/pages/servizi/index.json`
- **THEN** the system reports an invalid file name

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

### Requirement: Format of formatted texts
A `markdown` field SHALL contain text in GitHub Flavored Markdown, converted to HTML by the Site. The CMS SHALL write only Markdown in it, and SHALL store no other representation of the text. A `longtext` field SHALL contain plain text, without formatting. Every multiline text of the sections that Bro installs SHALL be a `markdown` field, and their components SHALL show its formatting.

#### Scenario: Text written by hand
- **WHEN** a developer writes Markdown in the file of a Page
- **THEN** the CMS can edit it and the Site shows it, without a conversion of the file

#### Scenario: Card with a formatted text
- **WHEN** the User writes a bold word and a link in the text of a card, in a Site activated with these definitions
- **THEN** the Site shows the bold word and the link, without symbols

#### Scenario: Site activated earlier
- **WHEN** a Site declares the text of its cards as `longtext`
- **THEN** the CMS shows a plain field, and the Site shows exactly what was written

#### Scenario: Text written in the CMS
- **WHEN** the User formats a text in the CMS
- **THEN** the file of the Page contains readable Markdown, and Sites already activated show it without an update
