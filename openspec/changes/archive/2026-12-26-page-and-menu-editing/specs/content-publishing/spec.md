# Spec Delta

## Purpose

Keep content changes private until the User publishes them, without losing drafts or overwriting work done on GitHub.

## ADDED Requirements

### Requirement: Browser drafts
The system SHALL save every change in the browser as it is made and restore it after a reload or browser restart. It SHALL show the number of unpublished changes throughout the Site area and SHALL let the User discard each one.

#### Scenario: Page reloaded
- **WHEN** the User reloads the browser with unpublished changes
- **THEN** the changes are still present

#### Scenario: Save not completed
- **WHEN** the browser cannot save a change
- **THEN** the system keeps showing the change, states that it is not saved, offers to retry, and does not publish

#### Scenario: Address change discarded
- **WHEN** the User discards the address change of a Page
- **THEN** the Page and the menu items that open it return to the previous address

#### Scenario: Change undone
- **WHEN** a draft becomes equal to the content on GitHub
- **THEN** it is no longer listed as a change

### Requirement: Single-commit publishing
The system SHALL publish all changes in one commit on the current default-branch head, without forcing the branch, and only when changed content is valid. It SHALL NOT modify files outside `bro/pages/`, `bro/navigation.json`, and `public/images/`.

#### Scenario: Changes published
- **WHEN** the User publishes valid changes
- **THEN** one commit contains all of them and the drafts are removed

#### Scenario: Edit saved in another tab during publishing
- **WHEN** another tab saves a newer edit while a commit is being written
- **THEN** the newer edit is kept as an unpublished change

#### Scenario: Publishing fails
- **WHEN** GitHub rejects the commit
- **THEN** all drafts are kept and the reason is shown

### Requirement: Conflict detection
When a file with a draft has also changed on GitHub, the system SHALL block publishing and let the User keep the draft or use the GitHub version. Changes to other files SHALL NOT cause a conflict.

#### Scenario: Same Page changed on GitHub
- **WHEN** a developer changes a Page that has a draft
- **THEN** the system identifies the Page and does not overwrite it without a decision

#### Scenario: Edit made on an old view
- **WHEN** the User edits a Page shown before a newer GitHub version was read
- **THEN** the system reports a conflict

#### Scenario: Other file changed on GitHub
- **WHEN** a developer changes only files without drafts
- **THEN** publishing succeeds and preserves the developer's changes

### Requirement: Deployment result
After publishing, the system SHALL show whether GitHub Actions is waiting, running, successful, or failed, with a link to the run. It SHALL let the User restart a failed run.

#### Scenario: Deployment fails
- **WHEN** a run for the published commit fails
- **THEN** the system reports the failure, links to its details, and offers to restart it

#### Scenario: No workflow
- **WHEN** no run exists for the published commit
- **THEN** the system states that the content is on GitHub and that no deployment was detected
