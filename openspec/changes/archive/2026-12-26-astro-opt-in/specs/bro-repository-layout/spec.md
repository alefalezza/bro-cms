# Spec Delta

## ADDED Requirements

### Requirement: Bro paths and ownership
Bro SHALL use `/bro/config.json`, `/bro/pages/`, and `/bro/navigation.json` for content, `/bro/sections.json` for developer definitions, and `/bro/astro/` for the adapter. It SHALL reserve `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/`. An upgrade SHALL replace only files under `/bro/astro/`. After installation, Bro SHALL NOT overwrite section definitions or files under `/src/`.

#### Scenario: Developer customized a component
- **WHEN** Bro upgrades a Site with a customized section component
- **THEN** the component is unchanged

## REMOVED Requirements

### Requirement: Reserved Bro working paths
**Reason**: The reserved paths now have defined formats and owners.
**Migration**: See "Bro paths and ownership".
