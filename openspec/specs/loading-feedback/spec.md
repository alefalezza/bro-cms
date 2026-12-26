# loading-feedback Specification

## Purpose

Show the User that Bro is working whenever it waits for GitHub, without distracting from editing.

## Requirements

### Requirement: Screen loading
While a screen or the first preview of a Page has nothing to show yet, the system SHALL show the animated symbol of the Bro logo with a text that says what is loading. The text SHALL be available to assistive technologies as a status. The symbol SHALL be replaced by the content, or by the error if loading fails. When one wait follows another, the animation SHALL continue.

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
The system SHALL show the small animated symbol beside the text of an action started by the User that is waiting for an answer, and beside the status of a deployment that Bro is following. Saving drafts and refreshing an open preview SHALL be described by text only.

#### Scenario: Publication running
- **WHEN** GitHub Actions is publishing the Site
- **THEN** the small symbol moves beside the status until the publication ends

#### Scenario: Status cannot be read
- **WHEN** reading the status of a running publication fails
- **THEN** the error appears and the symbol stops being shown

### Requirement: Reduced motion
When the system of the User asks to reduce motion, the symbol SHALL appear complete and still, and the text SHALL still describe the wait.

#### Scenario: Reduced motion requested
- **WHEN** a screen loads and reduced motion is active
- **THEN** the still symbol and the text appear
