# Spec Delta

## ADDED Requirements

### Requirement: Screen of a new Page
The system SHALL show the form of a new Page in a screen with its own address, without the list of Pages. When the User starts from a Page or from a segment without a Page, the form SHALL already propose that position. When the Site has languages, the screen SHALL say in which one the Page is created. Cancelling SHALL lead to the list in the same language and SHALL create nothing.

#### Scenario: New Page
- **WHEN** the User selects "Nuova pagina"
- **THEN** only the form appears, and the sidebar still marks the section of the Pages

#### Scenario: Subpage
- **WHEN** the User adds a subpage to `/servizi/`
- **THEN** the form proposes to place the Page below `/servizi/`

#### Scenario: Form reloaded
- **WHEN** the User reloads the screen
- **THEN** the form appears again with the same proposed position

#### Scenario: Form cancelled
- **WHEN** the User cancels while creating an English Page
- **THEN** the list of the English Pages appears

#### Scenario: Back from the editor
- **WHEN** the User creates a Page and then goes back with the browser
- **THEN** the list appears instead of the form
