## Why

Bro CMS needs a deterministic, safe way to classify repositories from their GitHub default branch before a user enters a workspace or initializes a Site. The existing repository listing rules do not distinguish README-only repositories, malformed configuration, or the recovery path for repositories with existing content.

## What Changes

- Classify each accessible repository using its GitHub default branch, regardless of that branch's name.
- Recognize a Site only when `/bro/config.json` is valid; classify malformed configuration as unsupported.
- Allow initialization only for an empty default branch or a branch containing exactly one root-level `README.md`, case-insensitively.
- Exclude all other unconfigured repositories from the eligible repository list.
- Route selection of a configured Site to an empty index page reserved for future content-management tools.
- Clear all Bro CMS browser-managed data on logout, not only the stored token.

## Capabilities

### New Capabilities
- `repository-selection`: Classify repositories by their default branch and present the appropriate selection, initialization, unsupported, and recovery outcomes.

### Modified Capabilities
- `github-authentication`: Refine the eligible repository list and logout behavior to use repository classification and remove all Bro CMS browser data.

## Impact

- GitHub repository-content and default-branch reads through the browser GitHub adapter.
- Worker repository-selection API, application routing, browser cache/overlay cleanup, and repository-selection UI.
- `github-authentication` specification.
