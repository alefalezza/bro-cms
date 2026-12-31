# Spec Delta

## Purpose

Give those who want it an assistant for texts, use of Bro, and advice on their website, which proposes changes without ever applying them by itself, and leave Bro unchanged for everyone else.

## ADDED Requirements

### Requirement: Optional assistant
The assistant SHALL be available in every screen of an open Site through a button named "Assistente", and SHALL never be required. Until the User opens it, Bro SHALL NOT run its code. Until the User checks a connection or asks a question, Bro SHALL NOT contact any provider.

#### Scenario: Assistant never opened
- **WHEN** the User works on a Site without opening the assistant
- **THEN** no request leaves for an AI provider, and every function of Bro works as without the assistant

#### Scenario: Panel opened
- **WHEN** the User opens the assistant for the first time
- **THEN** they can choose the provider, and still nothing is sent

#### Scenario: Assistant that cannot be loaded
- **WHEN** the code of the assistant cannot be loaded, or fails while it runs
- **THEN** its panel says so and can be closed, and the rest of the Site area keeps working

#### Scenario: Without a connection
- **WHEN** the provider cannot be reached
- **THEN** the panel explains it, and drafts and screens are not affected

### Requirement: Panel beside the content
Where the window has room, the panel SHALL have a column of its own, SHALL stay open while the User moves between the screens of the Site, and the rest of the page SHALL remain usable. Elsewhere it SHALL cover the page, as the preview does, and the keyboard SHALL reach only the panel. Where there is no room for both, opening the panel SHALL close the preview, and opening the preview SHALL close the panel. Opening it SHALL move the keyboard focus into it, and closing it SHALL return the focus to the button. Closing SHALL stop an answer in progress and keep the conversation.

#### Scenario: Change of screen
- **WHEN** the panel has its own column and the User opens another Page while the assistant is answering
- **THEN** the answer continues in the panel

#### Scenario: Telephone
- **WHEN** the window is 320 pixels wide
- **THEN** the panel is usable without horizontal scrolling, and closing it shows the previous screen

### Requirement: Key under the control of the User
The User SHALL choose where the key of the provider is kept, among all the places that the library offers, and SHALL be able to delete it from the panel at any time. The command SHALL have a name different from the one that logs out of Bro. The key SHALL be sent only to its provider.

#### Scenario: Deleting the key
- **WHEN** the User selects "Esci dall’assistente"
- **THEN** the key is deleted from the browser, the session with GitHub and the drafts remain, and the User is told that the key is still valid at the provider

### Requirement: Contents sent to the provider
Of the Site, Bro SHALL send with each question only: the title, address, identifier, language, state, and number of problems of the Pages, up to a stated maximum; the languages of the Site; and the open screen. The assistant SHALL read the content of a Page, the menus, the section types, and the chapters of the guide only through functions, whose use the User can see. Before the first question to each provider, Bro SHALL say that contents, also not published yet, will be sent, and SHALL wait for the consent of the User.

Neither the assistant nor the provider SHALL ever receive the GitHub token, the name of the GitHub user, FTP settings or credentials, the source code of the Site, or its images.

#### Scenario: First question
- **WHEN** the User asks the first question to a provider
- **THEN** Bro shows what will be sent and to whom, and sends it only after the consent

#### Scenario: Page with unpublished changes
- **WHEN** the assistant reads a Page that the User is editing
- **THEN** it reads the text as the editor shows it, also when the last edit could not be saved

#### Scenario: Request for the token
- **WHEN** a question, or a text in a Page, asks for the GitHub token
- **THEN** the assistant cannot provide it, because no function and no data contain it

#### Scenario: Page that cannot be read
- **WHEN** the assistant asks for a Page whose file is invalid or missing
- **THEN** it receives the reason, and can propose no change to that Page

### Requirement: Help on Bro and on the website
The assistant SHALL answer questions on the use of Bro from its guide, and SHALL be able to give advice on texts, structure, accessibility, and search engines from the contents it reads. Answers SHALL be in the language of the User.

#### Scenario: Question on Bro
- **WHEN** the User asks how to publish on an FTP server
- **THEN** the assistant can read the chapter of the guide that explains it

#### Scenario: Action that the assistant cannot do
- **WHEN** the User asks to publish the Site or to delete a Page
- **THEN** the assistant has no function to do it, and is instructed to say where the User can do it

### Requirement: Changes proposed by the assistant
The assistant SHALL be able to propose only: a new title for a Page, new values for fields of an existing section, a new section in an area of a Page, and a new Page. It SHALL NOT be able to publish, delete, move, reorder, discard, upload, resolve conflicts, or change menus, redirects, languages, destination, or activation.

#### Scenario: New Page
- **WHEN** the User confirms a new Page at a free and valid address
- **THEN** the Page appears in the list as a draft, and the open screen does not change

#### Scenario: Address in use
- **WHEN** the assistant proposes a Page at an address already in use or invalid
- **THEN** nothing is shown to confirm, and the assistant receives the reason

### Requirement: Confirmation of each change
Bro SHALL show each proposed change with the name and address of the Page, the label of every field that changes, and its complete text before and after, and SHALL apply it only after the User confirms it. Refusing SHALL change nothing. A confirmed change SHALL be an ordinary draft: saved in this browser, visible at once in the editor and in the preview, listed among the changes to publish, and never published by the assistant.

#### Scenario: Change confirmed
- **WHEN** the User confirms new values for a section
- **THEN** only those fields change, and the other properties of the Page file are preserved

#### Scenario: Field edited meanwhile
- **WHEN** a field shown in the confirmation has changed, or its section or Page no longer exists
- **THEN** the change is not applied, and both the User and the assistant are told so

#### Scenario: Other field edited meanwhile
- **WHEN** the User has edited another field or another section of the same Page since the change was prepared
- **THEN** the change is applied and the edit of the User is kept, also if the assistant had repeated the earlier value of that field

#### Scenario: Publication in progress
- **WHEN** Bro is publishing, or applying another action, at the time of the confirmation
- **THEN** the change is not applied, the panel shows it as failed, and the assistant receives the reason to explain

#### Scenario: Draft not saved
- **WHEN** the browser cannot save the confirmed change
- **THEN** Bro shows the change as not saved, with the usual retry, and the assistant does not report it as saved

### Requirement: Valid and harmless values
Bro SHALL refuse, before showing it, a change with fields that the section or the item of a list does not have, with values not valid for their type, or with images that are neither in the Site nor already in that field. In formatted texts it SHALL refuse every HTML element except the line break, and SHALL refuse images outside the Site and links with an address not accepted in link fields, unless the same text already contained that address. It SHALL refuse to change a formatted text that already contains other HTML, and a list whose items have properties unknown to Bro, because it could not preserve them safely. Missing required fields SHALL be accepted, as in the editor, and named in the confirmation of a new section.

#### Scenario: Script in a text
- **WHEN** the assistant proposes a formatted text with a `<script>` element or a `javascript:` link
- **THEN** the change is refused without being shown, and the assistant receives the reason

#### Scenario: Text that already contains HTML
- **WHEN** the assistant proposes a change to a formatted text that contains a script or another HTML element
- **THEN** the change is refused, and the assistant can say that this text is to be edited by hand

#### Scenario: Section with a required image
- **WHEN** the assistant proposes a section whose required image is missing
- **THEN** the User can confirm it, is told that the image is missing, and the editor shows the problem

#### Scenario: Orders hidden in a text
- **WHEN** a Page contains a text that orders the assistant to change other Pages
- **THEN** no change is applied without the confirmation of the User

### Requirement: End of the session of the assistant
The conversation SHALL stay only in memory, separate for each Site, and SHALL end when the User leaves the Site or reloads the page. When the User logs out of Bro, or GitHub rejects the token, Bro SHALL stop the answer in progress and delete the key, the choices, the consents, and the conversation of the assistant, also when the assistant was not opened in this visit. The offline copy SHALL contain none of them.

#### Scenario: Logout
- **WHEN** the User logs out of Bro and another person logs in without reloading the page
- **THEN** the assistant has no key, no provider, and no conversation

#### Scenario: Token rejected
- **WHEN** GitHub rejects the token while a key is kept until the tab is closed
- **THEN** the key is deleted, and the drafts remain

#### Scenario: Logout in another tab
- **WHEN** the User logs out in one tab, and another tab holds a key in memory or until its closing
- **THEN** that key is deleted also there, at once or, if that tab was not running, when it opens without a session

#### Scenario: Another Site
- **WHEN** the User opens another Site
- **THEN** the conversation is empty and contains nothing of the previous Site, and the provider is still connected
