# page-editing Specification

## Purpose

Let content managers create and maintain Bro Pages without knowledge of JSON, Astro, or Git.

## Requirements

### Requirement: Page list
The system SHALL show Bro Pages as a tree that follows their addresses, with title, address, draft state, and problems. The User SHALL be able to collapse branches. A segment that has subpages but no Page SHALL be shown with a way to create the Page. It SHALL state when a developer page replaces a Bro Page at the same address.

#### Scenario: Page changed by a developer into invalid JSON
- **WHEN** a Page file cannot be read
- **THEN** the list identifies it as unreadable and the other Pages remain editable

#### Scenario: File name not accepted by the build
- **WHEN** a developer adds a Page whose file name is not a valid address
- **THEN** the system reports the problem and the User can repair it by changing the address

#### Scenario: Subpage
- **WHEN** Pages exist at `/servizi/` and `/servizi/consulenza/`
- **THEN** the second is shown below the first

#### Scenario: Segment without a Page
- **WHEN** a Page exists at `/notizie/evento/` and none at `/notizie/`
- **THEN** the tree shows `notizie` with the Page below it and offers to create the missing Page

### Requirement: Page creation
The system SHALL create a Page from a title and an address proposed from that title, at the first level or below another Page or segment. It SHALL show the complete address before creation. It SHALL reject invalid addresses and addresses already used by a Bro Page or a developer page.

#### Scenario: Accented title
- **WHEN** the User enters the title "Perché noi"
- **THEN** the proposed address is `perche-noi`

#### Scenario: Address in use
- **WHEN** the address belongs to another Bro Page or a developer page
- **THEN** the Page is not created and the reason is shown

#### Scenario: Subpage created from its parent
- **WHEN** the User adds a subpage to `/servizi/` with the title "Consulenza"
- **THEN** the Page is created at `/servizi/consulenza/`

#### Scenario: Same last part below different parents
- **WHEN** Pages exist at `/italia/contatti/` and the User creates `/francia/contatti/`
- **THEN** the Page is created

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
The system SHALL let the User change the last part of a Page address and its parent, updating the menus and redirects that use it, and delete a Page after naming it in a confirmation. Deletion SHALL remove its menu items, keeping their children, and the redirects that lead to it. The confirmation SHALL state when redirects will be removed. Subpages of a deleted Page SHALL keep their addresses.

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

#### Scenario: Page with subpages deleted
- **WHEN** the User deletes `/servizi/` and `/servizi/consulenza/` exists
- **THEN** the confirmation says that the subpage stays, and it remains at its address

### Requirement: Moving a section
When the address of a Page with subpages changes, the system SHALL move the subpages with it, all together or not at all, after telling the User how many there are.

#### Scenario: Section moved
- **WHEN** the User moves `/servizi/`, which has three published subpages, below `/azienda/`
- **THEN** the four Pages have addresses below `/azienda/servizi/`, menus lead to them, and each old address has a redirect

#### Scenario: New address in use
- **WHEN** the new address of one subpage is already used
- **THEN** nothing moves and the system names that address

#### Scenario: Browser cannot save
- **WHEN** the browser fails to store the drafts of a move
- **THEN** no Page has moved

#### Scenario: Pages moved in two tabs
- **WHEN** the User moves one Page in a tab and another Page in a second tab opened earlier
- **THEN** both Pages keep their new addresses, menu items, and redirects

#### Scenario: Page below itself
- **WHEN** the User chooses a subpage of the Page as its new parent
- **THEN** the move is not possible

### Requirement: Pages by language
When the Site has languages, the system SHALL show the Pages of one language at a time and let the User choose the language. Each language SHALL have its own tree, with its home first and the other Pages beside it. Each Page SHALL name the languages in which its translation is missing. The chosen language SHALL still be shown after a reload.

#### Scenario: Language chosen
- **WHEN** the User chooses English
- **THEN** the list shows only English Pages, with `/en/` first and `/en/about/` at the same level

#### Scenario: Translation missing
- **WHEN** a Page has an English translation but no German one
- **THEN** the list shows that German is missing

#### Scenario: Language without Pages
- **WHEN** a language has no Page
- **THEN** the system explains how to translate an existing Page or create a new one

### Requirement: Addresses within a language
When the Site has languages, the system SHALL create a Page in the language shown, and SHALL refuse to create or move a Page to an address of another language. Only Pages of the same language SHALL be offered as parents. The home of a language other than the default SHALL keep its address.

#### Scenario: Page created in another language
- **WHEN** the User creates the Page "Contact" while English is shown
- **THEN** its address is `/en/contact/`

#### Scenario: Address reserved to a language
- **WHEN** the User creates an Italian Page with the address `en` and English is among the languages
- **THEN** the Page is not created and the reason is shown

#### Scenario: Home of a language
- **WHEN** the User opens the English home
- **THEN** its address cannot be changed and the Page can still be deleted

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
