## ADDED Requirements

### Requirement: Bro logo
Every header SHALL show the horizontal Bro logo as a link to the dashboard, named "Bro CMS" for assistive technologies. Its lettering SHALL use Outfit with weight 900, or the system typeface when Outfit is not available. Loading the typeface SHALL NOT delay the CMS. The browser tab SHALL show the Bro icon.

#### Scenario: Header shown
- **WHEN** the User opens the CMS, with or without a session
- **THEN** the header shows the logo and the browser tab shows the Bro icon

#### Scenario: Logo selected
- **WHEN** the User selects the logo while a Site is open
- **THEN** the list of sites opens

#### Scenario: Google Fonts unreachable
- **WHEN** the typeface cannot be loaded, or Google Fonts does not answer
- **THEN** the logo appears with its lettering in the system typeface and the CMS works as usual

## MODIFIED Requirements

### Requirement: Site identity in the header
While a site page is open, whatever the status of the repository, the application header SHALL show the Site name, the repository address as `owner/name`, and an icon link named "Dashboard". The name SHALL appear above the repository address and in larger text, and the dashboard link SHALL come before the Bro logo, on the left. The page content SHALL NOT repeat them. The Site name SHALL be the configured website name, or the repository name when no website name is available.

#### Scenario: Configured Site opened
- **WHEN** the User opens a configured Site
- **THEN** the header shows its website name, its repository address, and the link to the dashboard

#### Scenario: Repository without configuration
- **WHEN** the User opens a repository on which Bro is not active
- **THEN** the header shows the repository name as the Site name

#### Scenario: Site activated
- **WHEN** the User completes the activation of a Site
- **THEN** the header shows the new website name without a reload

#### Scenario: Site cannot be read
- **WHEN** the site page is still loading or its repository cannot be read
- **THEN** the header already shows the repository name, its address, and the link to the dashboard

#### Scenario: Long name
- **WHEN** the Site name or repository address does not fit in the header
- **THEN** the text is shortened visually, its full value remains available, and the dashboard link and logout remain usable

### Requirement: Dashboard unchanged
Apart from its header, the dashboard SHALL keep its current layout and behavior. Where the header of a Site fits in one row, the dashboard header SHALL have the same height. It SHALL show neither the sidebar nor the identity of a Site in the header.

#### Scenario: Header height
- **WHEN** the User moves between the dashboard and a Site in a window at least 768 pixels wide
- **THEN** the header keeps the same height

#### Scenario: Dashboard opened
- **WHEN** the User opens the list of sites
- **THEN** the header shows only the Bro logo and the User's session, and the list appears as before
