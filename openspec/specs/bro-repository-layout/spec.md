# bro-repository-layout Specification

## Purpose

Define the stable `/bro` directory that keeps Bro site configuration and reserves canonical locations for future Bro working files.

## Requirements

### Requirement: Bro configuration location
The system SHALL treat `/bro/config.json` as the configuration file that identifies a configured Bro site. A valid configuration SHALL be a JSON object with these required properties:

- `version`: a semantic-version string in `MAJOR.MINOR.PATCH` numeric form.
- `websiteName`: a non-empty string.
- `framework`: the string `astro`.

It MAY contain additional properties. The optional `productionBranch` property, when present, SHALL be a non-empty string; when absent, the system SHALL use `main` as the production branch.

#### Scenario: Configured Bro site
- **WHEN** a repository contains `/bro/config.json` that satisfies the required properties
- **THEN** the system recognizes it as a configured Bro site

#### Scenario: Extensible valid configuration
- **WHEN** `/bro/config.json` satisfies the required properties and contains additional properties
- **THEN** the system recognizes it as a configured Bro site

#### Scenario: Missing required configuration property
- **WHEN** `/bro/config.json` omits `version`, `websiteName`, or `framework`
- **THEN** the system does not recognize the repository as a configured Bro site

#### Scenario: Invalid configuration property
- **WHEN** `/bro/config.json` contains an invalid semantic version, blank website name, unsupported framework, or invalid production branch
- **THEN** the system does not recognize the repository as a configured Bro site

#### Scenario: Default production branch
- **WHEN** a valid `/bro/config.json` omits `productionBranch`
- **THEN** the system uses `main` as the production branch

### Requirement: Bro paths and ownership
Bro SHALL use `/bro/config.json`, `/bro/pages/`, `/bro/navigation.json`, and `/bro/redirects.json` for content, `/bro/sections.json` for developer definitions, and `/bro/astro/` for the adapter. It SHALL reserve `/bro/assets.json` and `/bro/assets/`. An upgrade SHALL replace only files under `/bro/astro/`, and MAY add missing files that a new capability needs. After installation, Bro SHALL NOT overwrite section definitions or files under `/src/`, with one exception: when the User saves languages without turning them off, it SHALL replace the layout of Bro Pages if its content is exactly one that Bro installed, after naming it.

#### Scenario: Developer customized a component
- **WHEN** Bro upgrades a Site with a customized section component
- **THEN** the component is unchanged

#### Scenario: Site activated before redirects existed
- **WHEN** a capability needs a route that the Site does not have
- **THEN** the route is added and no existing file is replaced

#### Scenario: Layout never changed
- **WHEN** the User turns languages on and the layout of Bro Pages is the one installed by Bro
- **THEN** the layout is replaced with one that supports languages

#### Scenario: Layout customized
- **WHEN** a developer changed anything in the layout of Bro Pages
- **THEN** the layout is never replaced

### Requirement: Deployment files
The optional `deployment` property of `/bro/config.json` SHALL describe the destination of the Site; when it is missing, the destination SHALL be GitHub Pages. Bro SHALL manage `/bro/deploy/` and SHALL generate `/.github/workflows/bro-deploy.yml`. Changing the destination SHALL preserve every other property of the configuration.

#### Scenario: Unknown property in the configuration
- **WHEN** a developer added a property to the configuration and the User changes the destination
- **THEN** the property is preserved

#### Scenario: Invalid deployment settings
- **WHEN** a developer leaves `deployment` invalid
- **THEN** content stays editable, the system explains the problem, and the User can save new settings

### Requirement: Language configuration
The optional `languages` property of `/bro/config.json` SHALL contain the code of the `default` language and a non-empty array of codes of the `others`, without repetitions. A code SHALL be a language of two or three letters, optionally followed by a script of four letters and a region of two letters, in lower case and separated by `-`. When the property is missing, the Site SHALL have one language. Changing languages SHALL preserve every other property of the configuration. An invalid value SHALL NOT prevent the system from recognizing a configured Bro site.

#### Scenario: Languages configured
- **WHEN** the configuration contains `"languages": { "default": "it", "others": ["en", "pt-br"] }`
- **THEN** the Site has Italian as its default language, English, and Brazilian Portuguese

#### Scenario: Site configured earlier
- **WHEN** the configuration has no `languages` property
- **THEN** it is valid and the Site has one language

#### Scenario: Other properties
- **WHEN** the configuration contains a destination and a property added by a developer, and the User changes the languages
- **THEN** both are preserved
