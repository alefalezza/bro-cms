## Context

See proposal.md for motivation. The current browser-only React application accepts a generic GitHub token, validates it with the GitHub user endpoint, and persists it in local storage. GitHub calls are made directly from the browser and no client secret or backend exists.

## Goals / Non-Goals

**Goals:**

- Make fine-grained personal access tokens the supported sign-in credential.
- Make GitHub's token-creation form prefill Bro CMS access details while preserving user's repository choice.
- Persist the signed-in credential until explicit CMS logout.
- Preserve direct browser-to-GitHub authentication and repository listing.

**Non-Goals:**

- GitHub OAuth, a backend token exchange, token creation automation, or server-side session management.
- Verifying every configured GitHub permission beyond the API responses required by current repository-list behavior.
- Editing repository content or adding permissions for future CMS capabilities.

## Decisions

### Use GitHub API validation and repository responses as authority

Authenticate against GitHub's authenticated-user endpoint, then request repositories through the existing authenticated repository-list endpoint. This proves token validity and delegates repository authorization to GitHub.

### Open GitHub's prefilled token-creation form

Construct GitHub's supported fine-grained-token creation URL with `name`, `description`, `expires_in=none`, and `contents=write`. GitHub does not support preselecting repositories through this URL, so Bro CMS instructs the user to choose resource owner and intended repositories in the GitHub form.

Alternative: manually document each token field. Rejected because prefilled GitHub parameters reduce configuration errors while GitHub remains responsible for permission and repository selection.

### Classify configured and empty repositories

Keep repositories whose `bro.config.json` can be loaded and parsed. Also keep repositories GitHub reports with zero content size, marking them ready for initialization. Exclude all other repositories. This provides a bootstrap path without exposing ordinary, unconfigured repositories.

GitHub can return public repositories outside fine-grained token's selected repository set, and the browser cannot query the token's selected set. Option 1 therefore accepts public empty repositories as initialization candidates; Bro configuration remains the filter for non-empty repositories.

### Persist credentials until explicit logout

Store a successfully validated token in local storage and restore it during startup. CMS logout removes it. GitHub token lifetime is requested as non-expiring, but an organization or enterprise policy may impose a shorter lifetime.

Alternative: session-only storage. Rejected because managers expect continued access until they explicitly sign out.

## Risks / Trade-offs

- Fine-grained token permissions or organization policies can prevent repository listing → display GitHub validation/listing failure and retain no authenticated state on validation failure.
- Persistent browser storage exposes a token to someone using the same browser profile → make sign-out visible and document that users must sign out on shared devices.
- Organization or enterprise policy can override non-expiring token request → let GitHub show its policy constraint and accept the resulting token lifetime.
- Raw GitHub responses do not distinguish all missing-permission cases → use clear user-facing authentication or repository-loading errors without exposing token details.
- Public empty repositories can appear despite not being selected in the fine-grained token → classify them as initialization candidates; a GitHub App or Bro-managed allowlist would be required to eliminate this limitation.

## Migration Plan

1. Replace existing generic-token wording with a prefilled fine-grained-token creation link while retaining persistent local storage.
2. On first load after deployment, remove legacy `github_token` local-storage state so users re-enter a token created through the new flow.
3. Roll back by restoring the former authentication implementation; no repository data migration is required.
