# Spec Delta

## ADDED Requirements

### Requirement: No accessible repository state
The system SHALL show the empty state only when listing succeeds and the token reaches no repository. It SHALL link to `https://github.com/new` and to the prefilled token form, because the token may not include an existing repository.

#### Scenario: No accessible repositories
- **WHEN** listing succeeds with zero repositories
- **THEN** the system shows the empty state

#### Scenario: Only incompatible repositories
- **WHEN** all accessible repositories are incompatible
- **THEN** the system lists them with their reasons instead of the empty state

#### Scenario: Listing failure
- **WHEN** listing fails
- **THEN** the system shows the failure instead of the empty state

## REMOVED Requirements

### Requirement: Empty eligible-repository state
**Reason**: The connection flow and its scenarios were redesigned.
**Migration**: See "No accessible repository state".
