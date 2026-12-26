# Spec Delta

## ADDED Requirements

### Requirement: Drafts at session end
Content drafts SHALL survive a token rejected by GitHub. Before an explicit logout deletes drafts, the system SHALL warn the User and allow cancellation.

#### Scenario: Token expires during editing
- **WHEN** GitHub rejects the current token while drafts exist
- **THEN** the drafts are available after the User connects again

#### Scenario: Drafts cannot be counted
- **WHEN** the User logs out and the system cannot determine whether drafts exist
- **THEN** it warns that changes may be lost and still allows logout

#### Scenario: Logout with drafts
- **WHEN** the User logs out while drafts exist
- **THEN** the system asks for confirmation before deleting them
