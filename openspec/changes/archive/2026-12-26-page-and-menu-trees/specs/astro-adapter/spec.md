# Spec Delta

## ADDED Requirements

### Requirement: Nested addresses
The installed adapter SHALL publish a Page at the address formed by every segment of its slug, below the prefix of the Site if there is one, without any change to the installed route.

#### Scenario: Nested Page built
- **WHEN** `/bro/pages/servizi/consulenza.json` is valid and the Site is built
- **THEN** the output contains `/servizi/consulenza/`

#### Scenario: Developer page in the same section
- **WHEN** a developer page exists at `/servizi/listino/`
- **THEN** both pages are in the output

### Requirement: Adapter update
When published content needs a newer adapter, the system SHALL update the outdated files under `/bro/astro/` in the same commit and SHALL name them before the User publishes. It SHALL NOT replace a file changed by a developer without a specific confirmation. It SHALL NOT replace files outside `/bro/astro/`.

#### Scenario: First subpage of an older Site
- **WHEN** the User publishes a subpage and the Site has an unchanged earlier adapter
- **THEN** the commit contains the subpage and the updated adapter

#### Scenario: Subpage added by a developer
- **WHEN** a developer has added a subpage that the installed adapter ignores and the User publishes any change
- **THEN** the commit also updates the adapter

#### Scenario: Ignored file that the new adapter rejects
- **WHEN** the update would make the build read an invalid Page file that the installed adapter ignores
- **THEN** nothing is published and the system names the file

#### Scenario: Adapter changed by a developer
- **WHEN** an outdated adapter file is not a version released by Bro
- **THEN** the system explains it, asks for confirmation, and publishes nothing if the User declines

#### Scenario: No need for the update
- **WHEN** published content works with the installed adapter
- **THEN** the adapter is not changed
