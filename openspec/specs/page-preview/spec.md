# page-preview Specification

## Purpose

Let content managers see a Page with its unpublished changes before visitors do.

## Requirements

### Requirement: Preview of unpublished changes
The system SHALL show, beside the Page editor, the Page rendered with the Site's own layout, components, styles, and menus, including every unpublished change. It SHALL update the preview after changes are saved in the browser and SHALL NOT write to GitHub.

#### Scenario: Text changed
- **WHEN** the User edits a field while the preview is open
- **THEN** the preview shows the new value without publishing and keeps its scroll position

#### Scenario: Image not published yet
- **WHEN** a Page uses an uploaded image that has not been published
- **THEN** the preview shows the image

#### Scenario: Site address clicked
- **WHEN** the User follows a link in the preview to another Bro Page
- **THEN** the preview shows that Page, or explains that the address is not a Bro Page

#### Scenario: Link within the shown Page
- **WHEN** the User follows a link to a section of the shown Page
- **THEN** the preview scrolls to that section

#### Scenario: Keyboard on a narrow screen
- **WHEN** the preview covers the editor
- **THEN** the keyboard reaches only the preview, and closing it returns the focus to the button that opens it

#### Scenario: Device chosen
- **WHEN** the User chooses the computer or telephone preview
- **THEN** the Page is laid out at the width of that device and reduced to fit the available space

### Requirement: Preview of unfinished content
The system SHALL render Pages with missing or invalid values, leaving out only what cannot be shown.

#### Scenario: Required value missing
- **WHEN** a section lacks a required value
- **THEN** the preview shows the rest of the section and Page

### Requirement: Preview limits
The system SHALL render the rest of a Page when one of its modules, styles, or scripts cannot be processed in the browser, and SHALL name what is missing. When nothing can be rendered, it SHALL explain why and allow retry.

#### Scenario: Framework component
- **WHEN** a Page uses a component that needs the Site's build
- **THEN** the preview shows a placeholder in its position and lists the component

#### Scenario: Error in a component
- **WHEN** a component contains an error
- **THEN** the system shows the reason and the editor remains usable

### Requirement: Preview isolation
Code of the Site SHALL NOT have access to the GitHub token, to drafts in browser storage, or to the CMS page. The system SHALL stop code that does not finish.

#### Scenario: Script reads browser storage
- **WHEN** a script of the Site tries to read the token during a preview
- **THEN** the browser denies access

#### Scenario: Endless code
- **WHEN** a component never finishes
- **THEN** the system stops it, reports the failure, and can start another preview

### Requirement: Astro version of the preview
The preview SHALL render with the runtime of the Astro major version that new Sites receive.

#### Scenario: New Site
- **WHEN** the User opens the preview of a Site just created by Bro
- **THEN** its Page is rendered by the same major version of Astro that builds it

#### Scenario: Features of a static build
- **WHEN** a component uses the logger or the cache of Astro
- **THEN** the preview shows the Page

#### Scenario: Line breaks between elements
- **WHEN** a component writes two elements on two lines
- **THEN** the preview shows them without a space between them, as the build does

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
