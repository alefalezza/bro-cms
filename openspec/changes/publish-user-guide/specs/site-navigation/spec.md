## ADDED Requirements

### Requirement: Link to the guide
Every header SHALL show, with or without a session, an icon link named "Guida" that opens the user guide in a new browser tab. Its address SHALL be relative to the address of Bro. It SHALL look and behave like the other icons of the header.

#### Scenario: User without a token
- **WHEN** a person opens Bro for the first time
- **THEN** the header of the login screen leads to the guide

#### Scenario: Guide opened while editing
- **WHEN** the User selects the icon in the editor of a Page
- **THEN** the guide opens in a new tab and the editor stays as it was

#### Scenario: Telephone
- **WHEN** a Site is open at a width of 320 pixels
- **THEN** the guide, the dashboard, and logout are all usable without horizontal scrolling

## MODIFIED Requirements

### Requirement: Dashboard unchanged
Apart from its header, the dashboard SHALL keep its current content, order, and behavior, and SHALL follow the visual style of the other screens. Where the header of a Site fits in one row, the dashboard header SHALL have the same height. It SHALL show neither the sidebar nor the identity of a Site in the header.

#### Scenario: Header height
- **WHEN** the User moves between the dashboard and a Site in a window at least 768 pixels wide
- **THEN** the header keeps the same height

#### Scenario: Dashboard opened
- **WHEN** the User opens the list of sites
- **THEN** the header shows only the Bro logo, the link to the guide, and the User's session, and the list shows the same information in the same order as before
