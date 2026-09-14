## Why

Bro CMS currently describes and persists a generic GitHub personal access token. Its browser-only GitHub access must instead guide managers to create fine-grained personal access tokens through a prefilled GitHub form, with permissions suited to Bro-managed repositories.

## What Changes

- Replace generic Personal Access Token authentication guidance with a link to GitHub's prefilled fine-grained token form.
- Prefill token name, description, non-expiring lifetime, and repository-content write permission required for Bro CMS; leave resource owner and repository selection to the user in GitHub.
- Validate a supplied token against GitHub before granting repository-list access.
- List repositories with valid `bro.config.json` files and empty repositories ready for Bro initialization.
- Persist the authenticated token until the user explicitly signs out of Bro CMS.

## Capabilities

### New Capabilities
- `github-authentication`: Fine-grained token creation, sign-in, validation, storage, and logout behavior.

### Modified Capabilities
- None.

## Impact

- Affects GitHub login form, authentication hook, browser credential storage, and repository-list authorization flow.
- Uses GitHub REST API with a user-created fine-grained personal access token; no backend or client secret is introduced.
