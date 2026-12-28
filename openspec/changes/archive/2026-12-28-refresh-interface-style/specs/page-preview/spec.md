# Spec Delta

## ADDED Requirements

### Requirement: Preview open by default
When the window has room for the editor and the preview side by side, the system SHALL open the preview together with the Page editor, without moving the keyboard focus. Otherwise the preview SHALL open only when the User asks for it. A choice of the User to open or close the preview SHALL prevail until they leave the editor.

#### Scenario: Wide window
- **WHEN** the User opens a Page in a window with room for the preview
- **THEN** the preview is already open beside the editor and the keyboard focus does not move to it

#### Scenario: Narrow window
- **WHEN** the User opens a Page in a window without room for the preview
- **THEN** only the editor appears, with the button that opens the preview

#### Scenario: Preview closed by the User
- **WHEN** the User closes the preview in a wide window and continues to edit
- **THEN** the preview stays closed until the User opens it again or leaves the editor

#### Scenario: Window made narrower
- **WHEN** the preview was opened by the system and the window no longer has room for it
- **THEN** the preview closes instead of covering the editor

#### Scenario: Window made wider
- **WHEN** the User has neither opened nor closed the preview and the window gains room for it
- **THEN** the preview opens beside the editor

### Requirement: Choice of the device
The preview SHALL offer the computer and telephone widths as two icon buttons named "Computer" and "Telefono". The names SHALL be available to assistive technologies and when the pointer rests on the buttons. The chosen device SHALL be identified visually and to assistive technologies.

#### Scenario: Telephone selected
- **WHEN** the User selects the telephone icon
- **THEN** the Page is laid out at the width of a telephone and the icon is marked as chosen

#### Scenario: Preview just opened
- **WHEN** the preview opens
- **THEN** the computer icon is marked as chosen
