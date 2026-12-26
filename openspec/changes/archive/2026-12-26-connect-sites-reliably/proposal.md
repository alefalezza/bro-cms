# Proposal

## Why

The connection flow loses credentials on temporary GitHub failures, presents errors as an empty repository list, breaks when Setup is reloaded, and hides existing Astro sites. Users must reach the right repository reliably before activation, Pages, and Menus can be built.

## What Changes

- Request Workflows and Actions write permissions in the prefilled GitHub token form.
- End the session only when GitHub rejects the credential; keep the token on any other failure.
- Report GitHub failures with a specific explanation and a retry action.
- List every accessible repository with its status, including existing Astro sites and the reason a repository cannot be used.
- Open sites from their URL, so reloads and shared links work, and replace the separate Setup route.
- Recover from Worker failures and never let them block logout.
- Use Italian throughout the interface.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `github-authentication`: token permissions, session lifetime, failure reporting.
- `repository-selection`: complete listing, adoptable and incompatible statuses, URL-based opening.
- `repository-empty-state`: shown only when the token reaches no repository.

## Impact

Affects authentication, Worker messaging, the GitHub adapter, and all screens. Tokens created earlier keep working for connection and initialization, but lack the permissions that activation needs. Initialization is redefined by `astro-opt-in`.

## Non-goals

Activating an existing Astro site, Pages, Menus, and publishing. See `astro-opt-in`.
