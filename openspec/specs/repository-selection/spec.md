# repository-selection Specification

## Purpose

Classify accessible repositories from their GitHub default branch so Bro CMS only opens configured Sites or safe initialization targets.

## Requirements

### Requirement: Default-branch repository classification
The system SHALL classify a repository using the content of its GitHub default branch, regardless of the branch name. It SHALL classify the repository as a configured Site only when that branch contains a valid `/bro/config.json`. When `/bro/config.json` is present but fails the existing Bro configuration validation, the system SHALL classify the repository as unsupported rather than initializable.

#### Scenario: Valid configuration on the default branch
- **WHEN** the default branch contains valid `/bro/config.json`
- **THEN** the system classifies the repository as a configured Site

#### Scenario: Configuration exists only outside the default branch
- **WHEN** valid `/bro/config.json` exists on a non-default branch but not on the default branch
- **THEN** the system does not classify the repository as a configured Site

#### Scenario: Malformed configuration on the default branch
- **WHEN** `/bro/config.json` is present on the default branch but fails the existing Bro configuration validation
- **THEN** the system classifies the repository as unsupported

#### Scenario: Invalid configuration takes precedence over initialization
- **WHEN** the default branch contains `/bro/config.json` that fails the existing Bro configuration validation and otherwise contains only an empty root or a root-level `README.md`
- **THEN** the system classifies the repository as unsupported rather than initializable

### Requirement: Initialization eligibility
The system SHALL classify an unconfigured repository as initializable only when its default branch is empty or contains exactly one root-level file named `README.md`, matched case-insensitively. The system SHALL classify every other unconfigured repository as unsupported.

#### Scenario: Empty default branch
- **WHEN** the default branch contains no files
- **THEN** the system classifies the repository as initializable

#### Scenario: README-only default branch
- **WHEN** the default branch contains exactly one root-level file whose name case-insensitively matches `README.md`
- **THEN** the system classifies the repository as initializable

#### Scenario: Additional content beside README
- **WHEN** the default branch contains a README file and any additional file or directory
- **THEN** the system classifies the repository as unsupported

#### Scenario: Other non-empty default branch
- **WHEN** the default branch contains content other than one root-level README file and lacks valid `/bro/config.json`
- **THEN** the system classifies the repository as unsupported

### Requirement: Repository selection revalidation
The system SHALL reclassify a repository from its current default branch when the User selects it. It SHALL allow entry only to repositories classified as configured Sites or initializable repositories.

#### Scenario: Eligible repository selected
- **WHEN** the User selects a repository classified as configured or initializable
- **THEN** the system allows the corresponding Site or Setup flow to begin

#### Scenario: Repository became unsupported
- **WHEN** a repository was previously eligible but is unsupported when selected
- **THEN** the system does not open a Site or Setup flow for that repository

### Requirement: Configured Site index
The system SHALL route the User to an empty Site index page when the User selects a configured Site. The index page SHALL be reserved for future content-management tools.

#### Scenario: Configured Site selected
- **WHEN** the User selects a configured Site
- **THEN** the application routes to that Site's empty index page
