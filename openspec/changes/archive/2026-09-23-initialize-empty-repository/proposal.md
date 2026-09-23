# Proposal

## Why

Repositories classified as ready for initialization currently route to a placeholder Setup page, so users cannot turn an empty or README-only repository into a configured Bro site. A minimal initialization flow is needed for the POC to create the canonical Bro configuration and show the resulting project information without requiring CMS content files.

## What Changes

- Add a Setup flow for an eligible empty or README-only repository.
- Show a short explanation and an `Inizializza Bro in questo repository` action instead of a configuration form.
- Create `/bro/config.json` with the repository name, the required Bro configuration fields, and the repository default branch as `productionBranch`.
- Navigate to the project's empty `index` page after successful initialization.
- Keep the index page empty for now; its content and configuration display will be defined by a later change.
- Do not create CMS content, navigation, redirect, or asset files during initialization.
- Provide failure feedback and prevent initialization of repositories that fail selection revalidation.

## Capabilities

### New Capabilities

- `repository-initialization`: Initialize an eligible repository with the minimal Bro configuration required to display a configured Site index.

### Modified Capabilities

- None.

## Impact

The Setup route and UI will become functional, the repository application/Worker will need a repository initialization operation, and the GitHub adapter will create the `/bro/config.json` file using the authenticated token. The configured Site index will remain the existing empty destination. Existing repository classification and CMS content contracts remain unchanged.
