# Spec Delta

## MODIFIED Requirements

### Requirement: Page address and deletion
The system SHALL let the User change a Page address, updating the menus and redirects that use it, and delete a Page after naming it in a confirmation. Deletion SHALL remove its menu items, keeping their children, and the redirects that lead to it. The confirmation SHALL state when redirects will be removed.

#### Scenario: Address changed
- **WHEN** the User changes the address of a Page used in a menu
- **THEN** the menu links to the new address

#### Scenario: Published address changed
- **WHEN** the User changes the address of a published Page
- **THEN** the editor states that the old address will lead to the Page

#### Scenario: Page deleted
- **WHEN** the User confirms the deletion of a Page with nested menu items
- **THEN** its item disappears and the nested items move up one level

#### Scenario: Destination of a redirect deleted
- **WHEN** the User deletes a Page that is the destination of two redirects
- **THEN** the confirmation says that two redirects will be removed, and they are removed with the Page
