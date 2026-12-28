# content-publishing Specification

## Purpose

Keep content changes private until the User publishes them, without losing drafts or overwriting work done on GitHub.

## Requirements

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
The system SHALL publish all changes in one commit on the current default-branch head, without forcing the branch, and only when changed content is valid. It SHALL NOT modify files outside `bro/pages/`, `bro/navigation.json`, `bro/redirects.json`, and `public/images/`, except to add missing files that support redirects when it publishes redirects, and to update adapter files as defined by `astro-adapter`. It SHALL name those files before the User publishes.

#### Scenario: Changes published
- **WHEN** the User publishes valid changes
- **THEN** one commit contains all of them and the drafts are removed

#### Scenario: Edit saved in another tab during publishing
- **WHEN** another tab saves a newer edit while a commit is being written
- **THEN** the newer edit is kept as an unpublished change

#### Scenario: Publishing fails
- **WHEN** GitHub rejects the commit
- **THEN** all drafts are kept and the reason is shown

#### Scenario: First redirect of a Site activated earlier
- **WHEN** the User publishes a redirect and the Site lacks the files that support redirects
- **THEN** the same commit adds them, and the redirect works after the deployment

#### Scenario: Support file already present
- **WHEN** a file that supports redirects exists, even if a developer changed it
- **THEN** publishing leaves it unchanged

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
After publishing, the system SHALL show whether GitHub Actions is waiting, running, successful, or failed, with a link to the run and, when the destination is known, to the Site at its public address. It SHALL let the User restart a failed run. Setup advice SHALL match the destination.

#### Scenario: Deployment fails
- **WHEN** a run for the published commit fails
- **THEN** the system reports the failure, links to its details, and offers to restart it

#### Scenario: FTP deployment fails
- **WHEN** a run of a Site published through FTP fails
- **THEN** the system suggests checking server, directory, and credentials, and links to the settings

#### Scenario: No workflow
- **WHEN** no run exists for the published commit
- **THEN** the system states that the content is on GitHub and that no deployment was detected

### Requirement: Discarding exchanged addresses
When the User discards the address change of a Page and another draft uses the address to which it returns, the system SHALL discard both, after naming the other Page in the confirmation.

#### Scenario: Pages that exchanged addresses
- **WHEN** the Pages at A and B have exchanged addresses and the User discards one of the changes
- **THEN** both Pages return to their published address and text

#### Scenario: New Page at a previous address
- **WHEN** the Page at A has moved, a new Page has been created at A, and the User discards the new Page
- **THEN** the new Page disappears and the move of the other one stays

#### Scenario: Move already published by another tab
- **WHEN** another tab has published the move of a Page and the User discards a later edit of it
- **THEN** the Page keeps its new address, menu items, and redirects

### Requirement: Discarding menus or redirects
When the User discards the changes to menus or to redirects, the system SHALL return that list to its published version, following Pages whose moves are still pending, and SHALL leave the other list unchanged.

#### Scenario: Redirects discarded after an exchange
- **WHEN** two Pages have exchanged addresses and the User discards the redirects
- **THEN** each menu item still leads to the same Page

### Requirement: Published Page replaced by a move
When a moved Page takes the address of a published Page that is deleted, the system SHALL name the replaced Page in the list of changes and in the confirmation that discards the move.

#### Scenario: Deleted Page replaced
- **WHEN** the User deletes Page B and moves Page A to its address
- **THEN** the change of A says that it replaces B

### Requirement: Language of changes
When the Site has languages, the list of unpublished changes SHALL show the language of each Page. Publishing SHALL be unavailable while two Pages of the same language are translations of the same Page, and the system SHALL name them.

#### Scenario: Translation to publish
- **WHEN** the User has created the English translation of a Page
- **THEN** the list shows the new Page as English

#### Scenario: Two translations in one language
- **WHEN** a developer has given the group of an English Page to another English Page
- **THEN** publishing is unavailable and both Pages are named

### Requirement: Discarding a deletion
When the User discards the deletion of a published Page, the system SHALL also restore the published menu items that open it, with the items that were below them, and the published redirects that lead to it. It SHALL keep every other unpublished change to menus and redirects.

#### Scenario: Deletion discarded
- **WHEN** the User deletes a Page that has a menu item with nested items and a redirect, then discards the deletion
- **THEN** menus and redirects are as before and nothing is left to publish

#### Scenario: Menu changed in the meantime
- **WHEN** the User deletes a Page, adds a menu item, and discards the deletion
- **THEN** the items of the Page return and the new item stays

#### Scenario: New Page at the deleted address
- **WHEN** the User deletes a published Page, creates a Page at its address, and discards that change
- **THEN** the published Page returns with its menu items and redirects
