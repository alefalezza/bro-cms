## Why

Bro-managed repository files need a single namespace. A stable `/bro` directory establishes a discoverable home for current configuration and future Bro working files.

## What Changes

- Update repository eligibility and all configuration lookup logic to use `/bro/config.json` exclusively.
- Reserve and document `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/` as Bro working-file locations without defining their internal formats or behavior.

## Capabilities

### New Capabilities
- `bro-repository-layout`: Canonical repository paths for Bro configuration and future working files.

### Modified Capabilities
- `github-authentication`: Repository eligibility uses `/bro/config.json`.

## Impact

- Affects GitHub repository validation, initialization, and documentation.
