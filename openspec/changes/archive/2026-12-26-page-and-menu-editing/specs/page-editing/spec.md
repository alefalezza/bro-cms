# Spec Delta

## Purpose

Let content managers create and maintain Bro Pages without knowledge of JSON, Astro, or Git.

## ADDED Requirements

### Requirement: Page list
The system SHALL list Bro Pages with title, address, draft state, and problems. It SHALL state when a developer page replaces a Bro Page at the same address.

#### Scenario: Page changed by a developer into invalid JSON
- **WHEN** a Page file cannot be read
- **THEN** the list identifies it as unreadable and the other Pages remain editable

#### Scenario: File name not accepted by the build
- **WHEN** a developer adds a Page whose file name is not a valid address
- **THEN** the system reports the problem and the User can repair it by changing the address

### Requirement: Page creation
The system SHALL create a Page from a title and an address proposed from that title. It SHALL reject invalid addresses and addresses already used by a Bro Page or a developer page.

#### Scenario: Accented title
- **WHEN** the User enters the title "Perché noi"
- **THEN** the proposed address is `perche-noi`

#### Scenario: Address in use
- **WHEN** the address belongs to another Bro Page or a developer page
- **THEN** the Page is not created and the reason is shown

### Requirement: Section editing
The system SHALL generate each section form from the Site's section definitions, with a suitable control for every field type. The User SHALL be able to add, reorder, and delete sections and list items in every area of the Page layout.

#### Scenario: Section type added by a developer
- **WHEN** the Site declares a new valid section type
- **THEN** the User can add and edit it without a CMS update

#### Scenario: Undeclared section
- **WHEN** a Page contains a section of an undeclared type
- **THEN** its values are preserved and the User can move or delete it

#### Scenario: Area no longer declared
- **WHEN** a Page contains sections in an area that its layout does not declare
- **THEN** the system offers to move them into the first area of the layout

#### Scenario: Malformed list item
- **WHEN** a list contains an item that is not an object
- **THEN** the item is marked and can be deleted, and the rest of the Page remains editable

#### Scenario: Unknown properties
- **WHEN** a Page contains properties that the definitions do not declare
- **THEN** editing the Page preserves them

### Requirement: Field problems
The system SHALL show missing and invalid values next to their fields and SHALL still save the draft.

#### Scenario: Required value missing
- **WHEN** a required field is empty
- **THEN** the field is marked, the draft is kept, and publishing is unavailable

### Requirement: Images
The system SHALL let the User select an image already in the Site or upload one of at most 5 MB in a web format. An upload SHALL NOT overwrite an existing file.

#### Scenario: Same file name
- **WHEN** the User uploads an image whose name is already used
- **THEN** the image receives a different name

#### Scenario: Name taken before publishing
- **WHEN** someone else publishes a different image with the name of an unpublished upload
- **THEN** the upload and its references receive a new name and both images are kept

#### Scenario: Unsupported file
- **WHEN** the file is too large or is not a supported image
- **THEN** it is rejected with an explanation

### Requirement: Page address and deletion
The system SHALL let the User change a Page address, updating the menus that use it, and delete a Page after naming it in a confirmation. Deletion SHALL remove its menu items and keep their children.

#### Scenario: Address changed
- **WHEN** the User changes the address of a Page used in a menu
- **THEN** the menu links to the new address

#### Scenario: Page deleted
- **WHEN** the User confirms the deletion of a Page with nested menu items
- **THEN** its item disappears and the nested items move up one level
