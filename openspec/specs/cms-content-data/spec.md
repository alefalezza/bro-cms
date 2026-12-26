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
The system SHALL store menus as a JSON array at `/bro/navigation.json`. Each menu SHALL contain a non-empty unique `name` and a `pageTree` array. Each node SHALL contain a non-empty `label`, a `children` array of nodes, and exactly one destination: `slug`, naming an existing Bro Page, or `url`, containing an absolute HTTP(S) URL or a site-relative path starting with one `/`. Additional properties SHALL be preserved recursively.

#### Scenario: Link to a developer page
- **WHEN** a menu node has the URL `/contatti/`
- **THEN** the node is valid even though no Bro Page has that slug

#### Scenario: Unknown Bro Page
- **WHEN** a node's `slug` does not name an existing Bro Page
- **THEN** the system rejects the navigation data

#### Scenario: Invalid destination
- **WHEN** a node has both destinations, neither destination, or a URL starting with `//`
- **THEN** the system rejects the navigation data

### Requirement: Page slug
The slug SHALL consist of one or more segments separated by `/`, each matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`, and SHALL correspond to the directories below `/bro/pages/`. `index` SHALL identify the home page and SHALL NOT be a segment of a longer slug. A Page SHALL NOT require a Page at its parent address.

#### Scenario: Nested Page
- **WHEN** the file `/bro/pages/servizi/consulenza.json` is valid
- **THEN** it is the Page with slug `servizi/consulenza`

#### Scenario: Reserved segment
- **WHEN** a file is named `/bro/pages/servizi/index.json`
- **THEN** the system reports an invalid file name
