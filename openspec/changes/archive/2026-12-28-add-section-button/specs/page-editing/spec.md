# Spec Delta

## ADDED Requirements

### Requirement: Adding a section
Below the sections of each area, the system SHALL show a button as wide as the content that adds a section. The choice of the type SHALL appear only after the User presses it, and the User SHALL be able to cancel it. A new section SHALL open and receive the keyboard focus.

#### Scenario: Button pressed
- **WHEN** the User presses "Aggiungi una sezione"
- **THEN** the menu with the types of section replaces the button

#### Scenario: Type chosen
- **WHEN** the User chooses a type
- **THEN** the new section opens at the end of the area, has the keyboard focus, and the button appears again

#### Scenario: Choice cancelled
- **WHEN** the User cancels the choice
- **THEN** the button appears again and the Page does not change
