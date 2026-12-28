# Spec Delta

## ADDED Requirements

### Requirement: Footer
Every screen of Bro SHALL end with a footer, with or without a session, also while it loads or shows an error. The footer SHALL show the symbol of the Bro logo without lettering and three links: "Che cos'è Bro" to the presentation, in the same tab; "Guida" to the user guide and "GitHub", with its icon, to the source code of Bro, both in a new tab.

#### Scenario: Presentation opened from a Site
- **WHEN** the User selects "Che cos'è Bro" while a Site is open
- **THEN** the presentation opens, and the back button of the browser returns to the same screen of the Site

#### Scenario: Screen reader
- **WHEN** a person moves between the regions of a screen
- **THEN** the footer is a region of its own, the symbol is ignored, and each link has a name

### Requirement: Position of the footer
The footer SHALL be at the bottom of the window when the content is short, and below the content when it is long. It SHALL NOT cover the content, the menu of a Site, or the preview, and SHALL be usable at a width of 320 pixels without horizontal scrolling.

#### Scenario: Short screen of a Site
- **WHEN** a screen of a Site fits in a window at least 768 pixels wide and high enough
- **THEN** the footer is visible without scrolling, and the button that keeps the menu open is just above it

#### Scenario: Long Page editor
- **WHEN** the User scrolls to the end of a long Page editor
- **THEN** the footer appears after the last content

#### Scenario: Preview over the editor
- **WHEN** the preview covers the editor in a narrow window
- **THEN** the footer is neither visible nor reachable with the keyboard

## MODIFIED Requirements

### Requirement: Dashboard unchanged
Apart from its header and footer, the dashboard SHALL keep its current content, order, and behavior, and SHALL follow the visual style of the other screens. Where the header of a Site fits in one row, the dashboard header SHALL have the same height. It SHALL show neither the sidebar nor the identity of a Site in the header.

#### Scenario: Header height
- **WHEN** the User moves between the dashboard and a Site in a window at least 768 pixels wide
- **THEN** the header keeps the same height

#### Scenario: Dashboard opened
- **WHEN** the User opens the list of sites
- **THEN** the header shows only the Bro logo, the link to the guide, and the User's session, and the list shows the same information in the same order as before

### Requirement: Bro logo
Every header SHALL show the horizontal Bro logo as a link named "Bro CMS" for assistive technologies. The link SHALL lead to the dashboard or, without a session, to the presentation of Bro. Its lettering SHALL use Outfit with weight 900, supplied by Bro itself, or the system typeface when Outfit is not available. Loading the typeface SHALL NOT delay the CMS and SHALL NOT contact other servers. The browser tab SHALL show the Bro icon.

#### Scenario: Header shown
- **WHEN** the User opens the CMS, with or without a session
- **THEN** the header shows the logo and the browser tab shows the Bro icon

#### Scenario: Logo selected
- **WHEN** the User selects the logo while a Site is open
- **THEN** the list of sites opens

#### Scenario: Logo selected without a session
- **WHEN** a person without a session selects the logo
- **THEN** the presentation of Bro is shown

#### Scenario: Google Fonts unreachable
- **WHEN** Google Fonts cannot be reached
- **THEN** the logo still appears in Outfit, because no screen of the CMS contacts Google Fonts

#### Scenario: Typeface not available
- **WHEN** the typeface supplied by Bro cannot be loaded
- **THEN** the logo appears with its lettering in the system typeface and the CMS works as usual
