# Spec Delta

## ADDED Requirements

### Requirement: Language of changes
When the Site has languages, the list of unpublished changes SHALL show the language of each Page. Publishing SHALL be unavailable while two Pages of the same language are translations of the same Page, and the system SHALL name them.

#### Scenario: Translation to publish
- **WHEN** the User has created the English translation of a Page
- **THEN** the list shows the new Page as English

#### Scenario: Two translations in one language
- **WHEN** a developer has given the group of an English Page to another English Page
- **THEN** publishing is unavailable and both Pages are named
