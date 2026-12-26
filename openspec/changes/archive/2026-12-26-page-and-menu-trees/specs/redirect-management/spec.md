# Spec Delta

## ADDED Requirements

### Requirement: Redirect replaced for a moment by its Page
When a Page leaves an address that a published redirect used, by moving again or by discarding the move, the system SHALL restore that redirect, unless another Page or redirect now uses the address. The redirect SHALL lead to the current address of its Page.

#### Scenario: Move discarded
- **WHEN** a published redirect leads from A to the Page at B, the User moves that Page to A, and then discards the move
- **THEN** the redirect from A is back and nothing is left to publish

#### Scenario: Page moved on
- **WHEN** the User moves that Page to A and then to C
- **THEN** both A and B lead to C
