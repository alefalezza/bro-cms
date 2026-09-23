# cms-content-data Specification

## Purpose

Define portable, validated JSON contracts for Bro CMS page content and navigation stored directly in a managed repository.

## Requirements

### Requirement: Page index format
The system SHALL store the complete page index as a JSON array at `/bro/pages.json`; a CMS content dataset without this file SHALL be invalid. Each entry SHALL contain `title`, `slug`, `createdAt`, `updatedAt`, and `author` properties. `title` and `author` SHALL be non-empty strings. `author` SHALL be a GitHub username of 1 to 39 ASCII alphanumeric characters and single hyphens only, with no leading or trailing hyphen; username comparisons SHALL be case-insensitive. `slug` SHALL be unique within the index, match `^[a-z0-9]+(?:-[a-z0-9]+)*$`, and identify the corresponding document at `/bro/pages/<slug>.json`. `createdAt` and `updatedAt` SHALL be UTC RFC 3339 timestamps in `YYYY-MM-DDTHH:mm:ss.sssZ` form, and `updatedAt` SHALL not precede `createdAt`. A page dataset SHALL contain a document for every index entry and SHALL not contain a `/bro/pages/*.json` document whose slug is absent from the index. Page-index entries MAY contain additional properties, and those properties, including nested objects and arrays, SHALL be preserved recursively when the entry is parsed and serialized.

#### Scenario: Index contains a page
- **WHEN** Bro CMS persists a page titled "About" with slug `about`
- **THEN** `/bro/pages.json` contains one entry with `title`, `slug`, `createdAt`, `updatedAt`, and `author`, and its document is `/bro/pages/about.json`

#### Scenario: Page slug is duplicated
- **WHEN** a page index would contain two entries with the same `slug`
- **THEN** the system rejects the invalid index

#### Scenario: Page document is missing
- **WHEN** an index entry's `/bro/pages/<slug>.json` document does not exist
- **THEN** the system treats the page data as invalid

#### Scenario: Page index is missing
- **WHEN** a CMS content dataset lacks `/bro/pages.json`
- **THEN** the system treats the CMS content dataset as invalid

#### Scenario: Page document is not indexed
- **WHEN** `/bro/pages/orphan.json` exists and `orphan` is absent from `/bro/pages.json`
- **THEN** the system treats the page data as invalid

#### Scenario: Page-index extension property round trip
- **WHEN** a page-index entry contains an additional property
- **THEN** parsing and serializing the dataset preserves that property and its value

### Requirement: Page document format
The system SHALL store each page document as a JSON object at `/bro/pages/<slug>.json`. The object SHALL contain a non-empty string `title`, a `metadata` array whose elements are JSON objects, and a `content` JSON object. The document `title` SHALL equal the title in its page-index entry. Page documents MAY contain additional properties, and those properties, including nested objects and arrays, SHALL be preserved recursively when the document is parsed and serialized. This recursive preservation includes additional properties within `metadata` objects and within the `content` object.

#### Scenario: Page document contains structured content
- **WHEN** Bro CMS stores content for indexed page `about`
- **THEN** `/bro/pages/about.json` contains `title`, `metadata`, and `content` with the required JSON types

#### Scenario: Page document title differs from index
- **WHEN** a page document title differs from title in its matching index entry
- **THEN** the system treats the page data as invalid

#### Scenario: Metadata contains a non-object value
- **WHEN** a page document's `metadata` array contains a value that is not a JSON object
- **THEN** the system rejects the page document

#### Scenario: Page-document extension property round trip
- **WHEN** a page document contains an additional property
- **THEN** parsing and serializing the dataset preserves that property and its value

### Requirement: Navigation menu format
The system SHALL store navigation menus as a JSON array at `/bro/navigation.json`; a CMS content dataset without this file SHALL be invalid. Each menu SHALL contain a non-empty string `name` and a `pageTree` array. Each page-tree node SHALL contain a non-empty string `label` and a `children` array of page-tree nodes. Each node SHALL contain exactly one destination: an internal node SHALL contain `slug`, SHALL not contain `url`, and its slug SHALL reference an entry in `/bro/pages.json`; an external node SHALL contain `url`, SHALL not contain `slug`, and its URL SHALL be an absolute HTTP or HTTPS URL. Menus and page-tree nodes MAY contain additional properties, and those properties, including nested objects and arrays, SHALL be preserved recursively when the navigation data is parsed and serialized. No constraints beyond those listed in this requirement are defined for navigation structure by this contract.

#### Scenario: Navigation contains nested internal pages
- **WHEN** a menu contains a page-tree node with child page nodes
- **THEN** every nested node has `label` and `children`, and each internal slug references an indexed page

#### Scenario: Navigation contains an external link
- **WHEN** a menu contains a link to `https://example.com`
- **THEN** its node contains `label`, `url`, and `children`, and omits `slug`

#### Scenario: Navigation node mixes destinations
- **WHEN** a page-tree node contains both `slug` and `url`
- **THEN** the system rejects the navigation data

#### Scenario: Navigation node lacks a destination
- **WHEN** a page-tree node contains neither `slug` nor `url`
- **THEN** the system rejects the navigation data

#### Scenario: Navigation references an unknown page
- **WHEN** an internal page-tree node's `slug` is absent from `/bro/pages.json`
- **THEN** the system treats the navigation data as invalid

#### Scenario: Navigation file is missing
- **WHEN** a CMS content dataset lacks `/bro/navigation.json`
- **THEN** the system treats the CMS content dataset as invalid

#### Scenario: Navigation extension property round trip
- **WHEN** a navigation menu or page-tree node contains an additional property
- **THEN** parsing and serializing the dataset preserves that property and its value
