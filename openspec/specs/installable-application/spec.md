# installable-application Specification

## Purpose

Let Users install Bro and its guide like a program, open them without a connection, and receive new versions without losing work.

## Requirements

### Requirement: Installation
Bro SHALL meet the conditions for which browsers offer to install a web application. The installed application SHALL be named "Bro", show the Bro icon, open the list of sites in its own window, and include the guide. Installation SHALL work in any directory in which Bro is published, and SHALL never be required to use Bro.

#### Scenario: Installation from the browser
- **WHEN** the User opens Bro in a browser that supports installation
- **THEN** the browser offers to install it, with the name and the icon of Bro

#### Scenario: Guide from the installed application
- **WHEN** the User selects "Guida" in the installed application
- **THEN** the guide opens as part of the same application, without the address bar of another website

#### Scenario: Browser without support
- **WHEN** a browser supports neither installation nor offline copies
- **THEN** Bro works as before and shows no error

### Requirement: Opening without a connection
After a complete visit, Bro SHALL open without a connection. It SHALL then explain that GitHub cannot be reached and offer a retry, and SHALL keep the token and the drafts. When the connection returns, the retry SHALL continue without a reload.

#### Scenario: Opened offline with a session
- **WHEN** a User with a saved token opens Bro without a connection
- **THEN** Bro appears with its logo and style, says that GitHub cannot be reached, and the User is still connected

#### Scenario: Connection restored
- **WHEN** the connection returns and the User selects "Riprova"
- **THEN** the list of sites appears

### Requirement: Contents of the offline copy
The offline copy SHALL contain only the public files of Bro and of the guide. It SHALL NOT contain the token, answers of GitHub, contents of sites, or credentials. Logout SHALL keep the offline copy, because it holds no data of the User.

#### Scenario: Site edited
- **WHEN** the User opens a Site and edits a Page
- **THEN** nothing about the Site is added to the offline copy

#### Scenario: Logout
- **WHEN** the User logs out and then opens Bro without a connection
- **THEN** the presentation of Bro appears

### Requirement: New version
When a new version has been downloaded, Bro SHALL show a notice with a button "Aggiorna", without interrupting the User. The new version SHALL replace the open one only after the User selects the button or closes every window of Bro and of the guide. Until then, every function of the open version SHALL keep working, also when its files are no longer online and also in the window of the first visit, once the offline copy is complete.

#### Scenario: Version published while editing
- **WHEN** a new version is published while the User is editing a Page
- **THEN** the notice appears, and the editor and the preview keep working

#### Scenario: Update accepted
- **WHEN** the User selects "Aggiorna"
- **THEN** Bro reloads on the same screen in the new version, and the drafts are still there

#### Scenario: Unsaved text
- **WHEN** the User selects "Aggiorna" while a change is not yet saved in the browser
- **THEN** the browser asks for confirmation before leaving the page

#### Scenario: Application left open
- **WHEN** Bro stays open for days
- **THEN** it looks for a new version at least when the User returns to its window

### Requirement: Several open windows
When the User updates Bro in one window, the other windows SHALL NOT reload by themselves. Each window of Bro SHALL say that Bro has been updated and offer to reload.

#### Scenario: Second window with work in progress
- **WHEN** two windows are open and the User updates the first
- **THEN** the second keeps its screen and its text, and shows a notice with the button "Ricarica"

### Requirement: Appearance without other servers
The typeface of the logo SHALL be included in Bro. Before the User connects, Bro SHALL NOT contact other servers.

#### Scenario: Bro opened without a session
- **WHEN** a person opens Bro for the first time
- **THEN** all requests go to the address of Bro, and the logo appears in its typeface
