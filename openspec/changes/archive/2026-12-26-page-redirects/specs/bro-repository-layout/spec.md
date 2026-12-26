# Spec Delta

## MODIFIED Requirements

### Requirement: Bro paths and ownership
Bro SHALL use `/bro/config.json`, `/bro/pages/`, `/bro/navigation.json`, and `/bro/redirects.json` for content, `/bro/sections.json` for developer definitions, and `/bro/astro/` for the adapter. It SHALL reserve `/bro/assets.json` and `/bro/assets/`. An upgrade SHALL replace only files under `/bro/astro/`, and MAY add missing files that a new capability needs. After installation, Bro SHALL NOT overwrite section definitions or files under `/src/`.

#### Scenario: Developer customized a component
- **WHEN** Bro upgrades a Site with a customized section component
- **THEN** the component is unchanged

#### Scenario: Site activated before redirects existed
- **WHEN** a capability needs a route that the Site does not have
- **THEN** the route is added and no existing file is replaced
