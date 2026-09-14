# bro-repository-layout Specification

## Purpose

Define the stable `/bro` directory that keeps Bro site configuration and reserves canonical locations for future Bro working files.

## Requirements

### Requirement: Bro configuration location
The system SHALL treat `/bro/config.json` as the configuration file that identifies a configured Bro site.

#### Scenario: Configured Bro site
- **WHEN** a repository contains valid `/bro/config.json`
- **THEN** the system recognizes it as a configured Bro site

### Requirement: Reserved Bro working paths
The system SHALL reserve these paths under `/bro` for Bro working files: `pages.json`, `pages/`, `navigation.json`, `redirects.json`, `assets.json`, and `assets/`. This change SHALL NOT define file formats, validation rules, or runtime behavior for these reserved paths.

#### Scenario: Future working-file paths
- **WHEN** a repository is initialized or evaluated as a Bro site
- **THEN** the documented Bro working-file paths are `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/`
