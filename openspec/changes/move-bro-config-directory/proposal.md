## Why

Bro-managed repository files currently have no single namespace, and the root-level `bro.config.json` conflicts with the intended `bro/` contract layout. A stable directory establishes a discoverable home for current configuration and future Bro working files.

## What Changes

- **BREAKING** Move the site configuration contract from root-level `bro.config.json` to `/bro/config.json`.
- Update repository eligibility and all configuration lookup logic to use `/bro/config.json` exclusively.
- Reserve and document `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/` as Bro working-file locations without defining their internal formats or behavior.

## Capabilities

### New Capabilities
- `bro-repository-layout`: Canonical repository paths for Bro configuration and future working files.

### Modified Capabilities
- `github-authentication`: Repository eligibility changes from root `bro.config.json` to `/bro/config.json`.

## Impact

- Affects GitHub repository validation, initialization, documentation, and existing Bro-managed repositories.
- Existing sites using root-level `bro.config.json` require migration to `/bro/config.json` before they are recognized.
