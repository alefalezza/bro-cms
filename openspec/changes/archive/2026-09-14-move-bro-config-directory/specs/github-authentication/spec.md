## MODIFIED Requirements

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
