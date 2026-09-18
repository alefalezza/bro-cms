## MODIFIED Requirements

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
