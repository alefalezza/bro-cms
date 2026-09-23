## MODIFIED Requirements

### Requirement: Token validation and eligible repository listing
The system SHALL validate a submitted fine-grained personal access token with GitHub before treating the user as authenticated. It SHALL list accessible repositories classified from their GitHub default branch as either configured Sites with valid `/bro/config.json` or initializable repositories with an empty default branch or exactly one root-level `README.md` file, matched case-insensitively. It SHALL not list unsupported repositories, including repositories with malformed Bro configuration or other non-empty unconfigured content.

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
- **WHEN** an accessible repository has malformed `/bro/config.json`
- **THEN** the system does not list the repository

#### Scenario: Invalid or revoked token
- **WHEN** a user submits an invalid, expired, revoked, or unsupported token
- **THEN** the system remains unauthenticated and displays an authentication error without listing repositories

#### Scenario: Token lacks repository access
- **WHEN** a valid token has no access to any repositories
- **THEN** the system authenticates the user and displays an empty repository list

### Requirement: Persistent browser credential
The system SHALL persist an authenticated token in browser storage until the user explicitly signs out of Bro CMS. On logout, it SHALL remove all Bro CMS browser-managed data, including the stored credential, cached workspace data, selected repository and branch state, and pending change overlays.

#### Scenario: Persistent sign-in
- **WHEN** a user signs in successfully
- **THEN** the token remains available after browser restart until the user logs out or browser storage is cleared

#### Scenario: Logout
- **WHEN** an authenticated user logs out
- **THEN** the system removes all Bro CMS browser-managed data and returns to the sign-in form
