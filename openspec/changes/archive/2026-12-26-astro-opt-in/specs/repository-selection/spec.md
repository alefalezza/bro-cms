# Spec Delta

## ADDED Requirements

### Requirement: Incomplete Site recognition
The system SHALL distinguish a repository with a valid `/bro/config.json` but no `/bro/astro/content.ts` as an incomplete Site, and SHALL open the activation screen for it.

#### Scenario: Configuration without adapter
- **WHEN** a repository contains valid configuration but no adapter
- **THEN** the list marks it as to be completed and its page offers activation
