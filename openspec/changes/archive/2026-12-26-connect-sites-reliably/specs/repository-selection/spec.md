# Spec Delta

## ADDED Requirements

### Requirement: Complete repository listing
The system SHALL list every repository returned by GitHub for the token, across all result pages, with owner, name, and status. It SHALL support text search and manual refresh. Incompatible repositories SHALL be shown separately, with the reason and without an open action. A repository whose contents GitHub did not return SHALL remain listed as unverified and SHALL NOT hide the others.

#### Scenario: More than one result page
- **WHEN** the token can access more than 100 repositories
- **THEN** all of them can be found in the list

#### Scenario: Unverified repository
- **WHEN** GitHub returns some repositories but not another
- **THEN** the returned repositories show their status and the other is marked as to be verified

### Requirement: Existing Astro project recognition
The system SHALL classify a writable, unconfigured, non-empty repository as adoptable when its root contains an `astro.config` file or its root `package.json` declares the `astro` dependency.

#### Scenario: Existing Astro site
- **WHEN** a repository contains an Astro project without `/bro/config.json`
- **THEN** the system lists it as an Astro site that can be activated

### Requirement: Current-content classification
The system SHALL classify a repository from the current content of its GitHub default branch, regardless of the branch name. An archived repository, or one the User cannot write to, SHALL be incompatible. Otherwise a valid `/bro/config.json` SHALL make it a configured Site, and a present but invalid one SHALL make it incompatible. Contents that GitHub does not return SHALL NOT be treated as an empty repository.

#### Scenario: Valid configuration on the default branch
- **WHEN** the default branch contains valid `/bro/config.json`
- **THEN** the system classifies the repository as a configured Site

#### Scenario: Configuration exists only outside the default branch
- **WHEN** valid `/bro/config.json` exists only on another branch
- **THEN** the system does not classify the repository as a configured Site

#### Scenario: Malformed configuration
- **WHEN** `/bro/config.json` is present but invalid
- **THEN** the system classifies the repository as incompatible because of its configuration

#### Scenario: Archived or read-only repository
- **WHEN** the repository is archived or the User lacks write permission
- **THEN** the system classifies it as incompatible because it cannot be modified

### Requirement: Empty repository recognition
The system SHALL classify a writable, unconfigured repository as initializable only when its default branch is empty or contains exactly one root-level file named `README.md`, matched case-insensitively. Any other unconfigured repository that is not an Astro project SHALL be incompatible.

#### Scenario: Empty default branch
- **WHEN** the default branch contains no files
- **THEN** the system classifies the repository as initializable

#### Scenario: README-only default branch
- **WHEN** the default branch contains only a root-level README
- **THEN** the system classifies the repository as initializable

#### Scenario: Other content
- **WHEN** the repository contains other files and is not an Astro project
- **THEN** the system classifies it as incompatible because it is not an Astro project

### Requirement: URL-based site opening
The system SHALL reread and reclassify a repository whenever its site page opens, whether from the list, a reload, or a shared link, and SHALL show the screen matching its current status.

#### Scenario: Reload
- **WHEN** the User reloads a site page
- **THEN** the same repository opens and its actions remain usable

#### Scenario: Status changed
- **WHEN** a listed repository has changed before the User opens it
- **THEN** the page shows its current status

#### Scenario: Inaccessible repository
- **WHEN** the URL names a repository that does not exist or that the token cannot access
- **THEN** the system explains the problem and links back to the list

### Requirement: Configured Site page
The system SHALL show the website name of a configured Site and a link back to the site list. The page is reserved for the Pages, Menu, and Publishing sections.

#### Scenario: Configured Site selected
- **WHEN** the User selects a configured Site
- **THEN** the site page shows its website name

## REMOVED Requirements

### Requirement: Default-branch repository classification
**Reason**: The connection flow and its scenarios were redesigned.
**Migration**: See "Current-content classification".

### Requirement: Initialization eligibility
**Reason**: The connection flow and its scenarios were redesigned.
**Migration**: See "Empty repository recognition".

### Requirement: Repository selection revalidation
**Reason**: The connection flow and its scenarios were redesigned.
**Migration**: See "URL-based site opening".

### Requirement: Configured Site index
**Reason**: The connection flow and its scenarios were redesigned.
**Migration**: See "Configured Site page".
