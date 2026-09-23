# github-authentication Specification

## Purpose

Provide browser-only GitHub access through a user-supplied fine-grained personal access token limited to repositories the user authorizes for Bro CMS.

## Requirements

### Requirement: Fine-grained token creation onboarding
The system SHALL identify the credential as a GitHub fine-grained personal access token and SHALL link to GitHub's fine-grained token creation form with Bro CMS token name, description, non-expiring lifetime, and repository Contents write permission prefilled. The system SHALL instruct users to choose the resource owner and only repositories they intend Bro CMS to manage before generating the token.

#### Scenario: User opens sign-in form
- **WHEN** an unauthenticated user views the sign-in form
- **THEN** the form identifies the required credential as a fine-grained personal access token and links to GitHub's prefilled token creation form

#### Scenario: User configures token in GitHub
- **WHEN** a user follows the token creation link
- **THEN** GitHub displays prefilled Bro CMS name, description, non-expiring lifetime, and Contents write permission while the user selects resource owner and allowed repositories

### Requirement: Token validation and eligible repository listing
The system SHALL validate a submitted fine-grained personal access token with GitHub before treating the user as authenticated. It SHALL list accessible repositories from the authenticated repository listing and classify each repository from its GitHub default branch as either a configured Site with valid `/bro/config.json` or an initializable repository with an empty default branch or exactly one root-level `README.md` file, matched case-insensitively. Repository listing pagination is not required for this proof of concept; if the user needs repositories from another listing page, the user can navigate to that page and request it separately. A failure while loading one listing page SHALL not block the rest of the application. It SHALL not list unsupported repositories, including repositories with a present `/bro/config.json` that fails the existing Bro configuration validation or other non-empty unconfigured content.

#### Scenario: Valid fine-grained token
- **WHEN** a user submits a valid fine-grained personal access token
- **THEN** the system authenticates the associated GitHub user and displays eligible configured or initializable repositories accessible through that token

#### Scenario: Empty repository
- **WHEN** an accessible repository has an empty default branch
- **THEN** the system lists it as ready for Bro initialization

#### Scenario: README-only repository
- **WHEN** an accessible repository's default branch contains exactly one root-level file named `README.md` with any letter casing
- **THEN** the system lists it as ready for Bro initialization

#### Scenario: Unconfigured non-empty repository
- **WHEN** an accessible repository has non-empty default-branch content other than exactly one root-level README file and does not contain valid `/bro/config.json`
- **THEN** the system does not list the repository

#### Scenario: Unsupported repository
- **WHEN** an accessible repository has a present `/bro/config.json` that fails the existing Bro configuration validation
- **THEN** the system does not list the repository

#### Scenario: First listing page fails
- **WHEN** the API request for the initially loaded repository-listing page fails
- **THEN** the system displays an error message with a retry button, keeps the rest of the application usable, and does not treat the failed page as an empty repository list

#### Scenario: Another listing page fails
- **WHEN** the user requests another repository-listing page and its API request fails
- **THEN** the system displays an error for that page, keeps already loaded pages and the rest of the application usable, and allows the user to navigate to another page or retry

#### Scenario: Invalid or revoked token
- **WHEN** a user submits an invalid, expired, revoked, or unsupported token
- **THEN** the system remains unauthenticated and displays an authentication error without listing repositories

#### Scenario: Token lacks repository access
- **WHEN** a valid token has no access to any repositories
- **THEN** the system authenticates the user and displays an empty repository list

### Requirement: Persistent browser credential
The system SHALL persist an authenticated token in browser storage until the user explicitly signs out of Bro CMS. On logout, it SHALL invalidate the token/session and send the existing Worker logout/invalidation command, then make a best-effort attempt to remove Bro-owned data from localStorage, sessionStorage, IndexedDB, Cache Storage, and Worker-owned authenticated state, while preserving all unrelated browser data. In localStorage and sessionStorage, Bro-owned data SHALL be identified by the `bro_` key prefix. In IndexedDB, Bro-owned databases SHALL be identified by the `bro_` database-name prefix. In Cache Storage, Bro-owned caches SHALL be identified by the `bro_` cache-name prefix. Cleanup failures, including Worker cleanup failures, do not block logout or invalidate the rest of the application.

#### Scenario: Persistent sign-in
- **WHEN** a user signs in successfully
- **THEN** the token remains available after browser restart until the user logs out or browser storage is cleared

#### Scenario: Logout
- **WHEN** an authenticated user logs out
- **THEN** the system invalidates the token/session, attempts to remove the credential and Bro-owned browser data, and returns to the sign-in form without blocking the rest of the application

#### Scenario: Logout preserves unrelated browser data
- **WHEN** an authenticated user logs out while the browser contains data not owned by Bro CMS
- **THEN** the system preserves localStorage and sessionStorage keys, IndexedDB databases, and Cache Storage caches whose names do not start with `bro_`
