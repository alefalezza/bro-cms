# github-authentication Specification

## Purpose

Provide browser-only GitHub access through a user-supplied fine-grained personal access token limited to repositories the user authorizes for Bro CMS.

## Requirements

### Requirement: Guided token creation
The system SHALL guide the User through creating a GitHub fine-grained personal access token and SHALL link to GitHub's form with name, description, non-expiring lifetime, and these repository permissions prefilled: Metadata read, Contents write, Workflows write, Actions write, Secrets write. The system SHALL instruct the User to select only the repositories Bro will manage. A token without the Secrets permission SHALL remain usable for everything except saving FTP credentials.

#### Scenario: User opens the token form
- **WHEN** the User follows the token creation link
- **THEN** GitHub shows the form with the Bro CMS name, description, lifetime, and permissions prefilled

#### Scenario: Token created earlier
- **WHEN** the User is connected with a token without the Secrets permission
- **THEN** Pages, menus, redirects, and publishing work as before

### Requirement: Token validation
The system SHALL validate a submitted token with GitHub, ignoring surrounding spaces, before treating the User as authenticated. After authentication it SHALL list repositories as defined by `repository-selection`. It SHALL distinguish a rejected token from an unavailable GitHub, an exhausted request quota, and a missing permission.

#### Scenario: Valid token
- **WHEN** the User submits a valid token
- **THEN** the system authenticates the User and shows the accessible repositories

#### Scenario: Rejected token
- **WHEN** GitHub rejects the submitted token
- **THEN** the User remains unauthenticated and is told that the token is invalid, expired, or revoked

#### Scenario: GitHub unavailable during login
- **WHEN** GitHub cannot be reached while validating the submitted token
- **THEN** the system reports the connection problem and does not describe the token as invalid

#### Scenario: Listing fails
- **WHEN** GitHub does not return the repository list
- **THEN** the system explains the failure, offers a retry, and does not show an empty list

### Requirement: Credential lifetime
The system SHALL keep an authenticated token in browser storage until the User signs out or GitHub rejects it with an authentication failure. Any other failure SHALL preserve the token. On logout, the system SHALL make a best-effort attempt to remove Bro-owned data, identified by the `bro_` prefix, from localStorage, sessionStorage, IndexedDB, and Cache Storage, and to clear the Worker session, while preserving unrelated data; on rejection, it SHALL remove the stored token and clear the Worker session but keep drafts. Logout SHALL NOT wait for the Worker.

#### Scenario: Persistent sign-in
- **WHEN** the User returns after closing the browser
- **THEN** the User is still signed in

#### Scenario: Temporary failure on return
- **WHEN** GitHub is unavailable or rate-limited while the saved token is checked
- **THEN** the token is preserved

#### Scenario: Saved token rejected
- **WHEN** GitHub rejects the saved token
- **THEN** the system removes it and asks for a new one, explaining why

#### Scenario: Logout with a failed Worker
- **WHEN** the User logs out and the Worker does not respond
- **THEN** the token is removed and the presentation of Bro is shown, with the connection dialog closed

#### Scenario: Logout preserves unrelated browser data
- **WHEN** the User logs out
- **THEN** data without the `bro_` prefix is preserved

### Requirement: Drafts at session end
Content drafts SHALL survive a token rejected by GitHub. Before an explicit logout deletes drafts, the system SHALL warn the User and allow cancellation.

#### Scenario: Token expires during editing
- **WHEN** GitHub rejects the current token while drafts exist
- **THEN** the drafts are available after the User connects again

#### Scenario: Drafts cannot be counted
- **WHEN** the User logs out and the system cannot determine whether drafts exist
- **THEN** it warns that changes may be lost and still allows logout

#### Scenario: Logout with drafts
- **WHEN** the User logs out while drafts exist
- **THEN** the system asks for confirmation before deleting them

### Requirement: Connection dialog
The instructions to create a token and the field to submit it SHALL appear in a modal dialog, opened by buttons named "Connetti GitHub". The User SHALL be able to close it with a button or the Escape key. A click outside SHALL NOT close it. Closing SHALL discard the submitted text.

#### Scenario: Dialog opened
- **WHEN** the User selects "Connetti GitHub"
- **THEN** the dialog opens with the instructions and the token field, and the page behind it cannot be used

#### Scenario: Dialog closed
- **WHEN** the User presses Escape or selects "Chiudi"
- **THEN** the dialog closes and the keyboard focus returns to the button that opened it

#### Scenario: Return from GitHub
- **WHEN** the User creates the token in the other tab, returns, and clicks outside the dialog
- **THEN** the dialog stays open

#### Scenario: Telephone
- **WHEN** the dialog opens in a window 320 pixels wide
- **THEN** all its contents can be reached by scrolling only vertically

### Requirement: Abandoned connection
Closing the dialog while GitHub is checking the token SHALL abandon the connection.

#### Scenario: Closed during the check
- **WHEN** the User closes the dialog while the token is being checked, and GitHub then accepts it
- **THEN** the User remains without a session and the token is not stored

### Requirement: Request for a new token
When GitHub rejects the saved token, the system SHALL open the dialog by itself with the reason. After the User closes it, a later opening SHALL NOT repeat that reason.

#### Scenario: Token expired during use
- **WHEN** GitHub rejects the token while a Site is open
- **THEN** the dialog appears over the presentation and explains that the token has expired or is no longer valid

#### Scenario: Dialog reopened
- **WHEN** the User closes that dialog and selects "Connetti GitHub"
- **THEN** the dialog opens without an error
