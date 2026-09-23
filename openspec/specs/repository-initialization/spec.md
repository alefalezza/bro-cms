# repository-initialization Specification

## Purpose

Allow users to initialize an eligible empty or README-only GitHub repository as a minimal Bro site and navigate to its empty project index without creating CMS content files.

## Requirements

### Requirement: Minimal repository initialization
The system SHALL allow the User to initialize a repository that has been revalidated as empty or containing only a root-level `README.md`. Initialization SHALL create `/bro/config.json` with a valid Bro configuration containing `version: "1.0.0"`, `websiteName` equal to the repository name, `framework: "astro"`, and `productionBranch` equal to the repository default branch.

#### Scenario: Initialize an empty repository
- **WHEN** the User activates initialization for an empty eligible repository
- **THEN** the system creates `/bro/config.json` with the required configuration and reports initialization success

#### Scenario: Initialize a README-only repository
- **WHEN** the User activates initialization for an eligible repository containing only a root-level `README.md`
- **THEN** the system creates `/bro/config.json` and preserves the existing `README.md`

#### Scenario: CMS files are not created during initialization
- **WHEN** initialization succeeds
- **THEN** the system does not create `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, or `/bro/assets/`

### Requirement: Setup action
The system SHALL show an initialization page for an eligible repository with a message explaining that the repository is empty and a button labeled `Inizializza Bro in questo repository`. The system SHALL not require additional configuration input before the User activates this button.

#### Scenario: Eligible repository opens Setup
- **WHEN** the User selects an initializable repository
- **THEN** the application opens Setup with the empty-repository message and initialization button

#### Scenario: User starts initialization
- **WHEN** the User activates `Inizializza Bro in questo repository`
- **THEN** the system starts initialization and shows a loading state until it succeeds or fails

### Requirement: Empty Site index routing
The system SHALL navigate to the configured project's empty `index` page after successful initialization. This change SHALL NOT define content or configuration display requirements for the index page.

#### Scenario: Successful initialization opens empty index
- **WHEN** GitHub accepts creation of the valid `/bro/config.json`
- **THEN** the application navigates to the project's empty index page

#### Scenario: Index has no CMS content yet
- **WHEN** the configured project has no CMS content files
- **THEN** the index page remains empty and usable

### Requirement: Initialization revalidation and failure handling
The system SHALL revalidate the selected repository immediately before initialization and SHALL create the configuration only when the repository remains eligible. If validation or creation fails, the system SHALL report an error, keep the Setup page usable, and SHALL NOT navigate to the configured Site index.

#### Scenario: Repository is no longer eligible
- **WHEN** the selected repository is no longer empty or README-only when the User activates initialization
- **THEN** the system refuses initialization and does not create `/bro/config.json`

#### Scenario: GitHub creation fails
- **WHEN** GitHub rejects the configuration-file creation request
- **THEN** the system reports the failure and remains on Setup
