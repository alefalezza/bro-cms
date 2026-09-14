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
The system SHALL validate a submitted fine-grained personal access token with GitHub before treating the user as authenticated. It SHALL list accessible repositories that either contain valid `/bro/config.json` or are empty and ready for Bro initialization; repositories that are non-empty and lack valid Bro configuration SHALL not be listed.

#### Scenario: Valid fine-grained token
- **WHEN** a user submits a valid fine-grained personal access token
- **THEN** the system authenticates the associated GitHub user and displays eligible configured or empty repositories accessible through that token

#### Scenario: Empty repository
- **WHEN** an accessible repository has no repository content
- **THEN** the system lists it as ready for Bro initialization

#### Scenario: Unconfigured non-empty repository
- **WHEN** an accessible repository has content but does not contain valid `/bro/config.json`
- **THEN** the system does not list the repository

#### Scenario: Invalid or revoked token
- **WHEN** a user submits an invalid, expired, revoked, or unsupported token
- **THEN** the system remains unauthenticated and displays an authentication error without listing repositories

#### Scenario: Token lacks repository access
- **WHEN** a valid token has no access to any repositories
- **THEN** the system authenticates the user and displays an empty repository list

### Requirement: Persistent browser credential
The system SHALL persist an authenticated token in browser storage until the user explicitly signs out of Bro CMS and SHALL remove the stored credential on logout.

#### Scenario: Persistent sign-in
- **WHEN** a user signs in successfully
- **THEN** the token remains available after browser restart until the user logs out or browser storage is cleared

#### Scenario: Logout
- **WHEN** an authenticated user logs out
- **THEN** the system removes the token from browser storage and returns to the sign-in form
