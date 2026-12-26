# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
