# Spec Delta

## MODIFIED Requirements

### Requirement: Icons of buttons
Every button SHALL show an icon that represents its function, before its text when it has one. The same function SHALL have the same icon in every screen. While the User waits for GitHub or for the preparation of an image, the animated symbol of the logo SHALL replace the icon of the button that started the action. Actions that only change the drafts in the browser SHALL keep their icon. The buttons inside the panel of the assistant and its confirmation MAY show only their text.

#### Scenario: Button with text
- **WHEN** a screen shows a button with text
- **THEN** an icon appears before the text

#### Scenario: Button without text
- **WHEN** a button shows only an icon
- **THEN** its name is available to assistive technologies and when the pointer rests on it

#### Scenario: Action in progress
- **WHEN** the User starts a publication
- **THEN** the button shows the animated symbol in place of its icon

### Requirement: Secondary and inactive buttons
Secondary buttons and buttons that cannot be used SHALL have no border and SHALL have a solid, light background. A button that cannot be used SHALL also look different from a secondary button. Buttons that delete SHALL be secondary buttons with red text on a light red background. Inside the panel of the assistant they MAY look like the other secondary buttons. Icon buttons in the header and the row that opens a section of a Page SHALL show the light background only when the pointer rests on them.

#### Scenario: Secondary action
- **WHEN** a form shows "Annulla" beside its main action
- **THEN** "Annulla" has a light background and no border

#### Scenario: Main action not available
- **WHEN** the main action of a form cannot be used yet
- **THEN** its button has the light background and appears dimmed

#### Scenario: Deletion
- **WHEN** a screen offers to delete a Page or a menu
- **THEN** the button has a light red background and red text
