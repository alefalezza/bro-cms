## Why

Bro CMS currently recognizes any parseable `/bro/config.json`, so it cannot reliably distinguish a configured Site from arbitrary JSON. A minimal extensible contract is required before repository selection can validate Sites.

## What Changes

- Define required `/bro/config.json` fields: semantic-version `version`, non-empty `websiteName`, and Astro `framework`.
- Define optional `productionBranch`, defaulting to `main`.
- Allow additional configuration properties so later capabilities can extend the contract without invalidating a Site.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities
- `bro-repository-layout`: Define the valid, extensible Bro configuration contract at `/bro/config.json`.

## Impact

- Bro configuration validation and repository classification.
- Setup scaffolding that writes `/bro/config.json`.
- The pending `select-repository` change, which depends on this contract.
