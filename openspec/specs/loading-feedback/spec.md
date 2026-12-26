# loading-feedback Specification

## Purpose

TBD - created by archiving change bro-loader. Update Purpose after archive.

## Requirements

### Requirement: Screen loading
While a screen or the first preview of a Page has nothing to show yet, the system SHALL show the animated symbol of the Bro logo with a text that says what is loading. The text SHALL be announced by assistive technologies. The symbol SHALL be replaced by the content, or by the error if loading fails.

#### Scenario: Site opened
- **WHEN** the User opens a Site and GitHub has not answered yet
- **THEN** the animated symbol appears with "Apertura del sito..."

#### Scenario: Preview opened
- **WHEN** the User opens the preview and the Page is not ready yet
- **THEN** the animated symbol appears in place of the Page

#### Scenario: Loading failed
- **WHEN** GitHub cannot be reached
- **THEN** the error replaces the symbol

### Requirement: Action in progress
The system SHALL show the small animated symbol beside the text of an action started by the User that is waiting for an answer, and beside the status of a deployment that is not finished. Saving drafts and refreshing an open preview SHALL be described by text only.

#### Scenario: Publication running
- **WHEN** GitHub Actions is publishing the Site
- **THEN** the small symbol moves beside the status until the publication ends

### Requirement: Reduced motion
When the system of the User asks to reduce motion, the symbol SHALL appear complete and still, and the text SHALL still describe the wait.

#### Scenario: Reduced motion requested
- **WHEN** a screen loads and reduced motion is active
- **THEN** the still symbol and the text appear
