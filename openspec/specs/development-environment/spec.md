# development-environment Specification

## Purpose

Give everyone who works on Bro, and the workflow that publishes it, the same tools, versions, and commands.

## Requirements

### Requirement: Package manager
The repository of Bro SHALL use pnpm, in the version declared in `package.json`, and SHALL contain only its lockfile. Developers and the workflow that publishes Bro SHALL use the same versions of pnpm and of the dependencies.

#### Scenario: Clean copy
- **WHEN** a developer runs `pnpm install --frozen-lockfile` in a new copy of the repository
- **THEN** the versions of the lockfile are installed and tests, lint, and build succeed

#### Scenario: Lockfile not updated
- **WHEN** a commit changes the dependencies in `package.json` but not the lockfile
- **THEN** the workflow fails and nothing is published

### Requirement: Development documentation
The README SHALL describe the required tools, the installation, and the commands to run, test, check, and build Bro.

#### Scenario: New developer
- **WHEN** a developer follows the README in a new copy of the repository
- **THEN** Bro opens in the browser and the tests run

### Requirement: Sites keep their package manager
The package manager of Bro SHALL NOT affect the Sites that it manages.

#### Scenario: Site with npm
- **WHEN** Bro is activated on a Site that has a `package-lock.json`
- **THEN** the workflow installed in the Site uses npm
