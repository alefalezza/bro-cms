## ADDED Requirements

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
