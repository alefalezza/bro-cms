# Spec Delta

## Purpose

Let Users always recognize which Site they are managing, move between its sections, and return to the dashboard.

## ADDED Requirements

### Requirement: Site identity in the header
While a site page is open, whatever the status of the repository, the application header SHALL show the Site name, the repository address as `owner/name`, and an icon link named "Dashboard". The name SHALL appear above the repository address and in larger text, and the dashboard link SHALL come before the application name, on the left. The page content SHALL NOT repeat them. The Site name SHALL be the configured website name, or the repository name when no website name is available.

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

### Requirement: Link to the GitHub repository
The repository address in the header SHALL be a link that opens the repository on GitHub in a new browser tab.

#### Scenario: Repository address selected
- **WHEN** the User selects the repository address
- **THEN** the repository opens on GitHub in a new tab and the CMS stays open

### Requirement: Return to the dashboard
The dashboard link in the header SHALL open the list of sites.

#### Scenario: Dashboard link selected
- **WHEN** the User selects the dashboard link from any screen of a Site
- **THEN** the list of sites opens and the header no longer shows the identity of a Site

### Requirement: Section sidebar
The system SHALL show the Pages, Menu, and Publishing sections of a configured Site in a sidebar beside the content, instead of tabs. The sidebar SHALL be present on every screen of the Site, SHALL remain visible while the content scrolls, and SHALL identify the current section visually and to assistive technologies.

#### Scenario: Section selected
- **WHEN** the User selects a section in the sidebar
- **THEN** its screen opens beside the sidebar and the section is marked as current

#### Scenario: Page editor open
- **WHEN** the User edits a Page
- **THEN** the sidebar marks Pages as the current section

#### Scenario: Long content
- **WHEN** the User scrolls a long Page editor
- **THEN** the sidebar remains visible

#### Scenario: Site not configured
- **WHEN** the site page shows activation or explains why the repository cannot be used
- **THEN** no sidebar is shown

### Requirement: Sidebar counters
The sidebar SHALL show the number of unpublished changes beside Publishing and the number of menu problems beside Menu. It SHALL omit a counter that is zero.

#### Scenario: Unpublished change
- **WHEN** the User edits content in any section
- **THEN** the updated number of unpublished changes appears beside Publishing

#### Scenario: Menu problem
- **WHEN** a menu contains items to correct
- **THEN** their number appears beside Menu

#### Scenario: Nothing to report
- **WHEN** there are no unpublished changes and no menu problems
- **THEN** the sidebar shows no counters

### Requirement: Narrow screens
When the window has no room for a sidebar beside the content, the system SHALL show the same sections above the content, always visible without opening a menu. No site screen SHALL require horizontal page scrolling at a width of 320 pixels.

#### Scenario: Telephone
- **WHEN** the User opens a configured Site on a telephone
- **THEN** the sections and their counters appear above the content, which uses the full width

### Requirement: Header icons
Every header with a session SHALL show logout as an icon. The dashboard link of a Site SHALL be an icon of nine tiles, three by three. The name of each icon SHALL be available to assistive technologies and when the pointer rests on the icon. The icons SHALL have no border and SHALL be highlighted when the pointer rests on them.

#### Scenario: Logout icon selected
- **WHEN** the User selects the logout icon, on the dashboard or in a Site
- **THEN** the existing logout starts, including its warning about unpublished changes

### Requirement: Dashboard unchanged
Apart from its header, the dashboard SHALL keep its current layout and behavior. Where the header of a Site fits in one row, the dashboard header SHALL have the same height. It SHALL show neither the sidebar nor the identity of a Site in the header.

#### Scenario: Header height
- **WHEN** the User moves between the dashboard and a Site in a window at least 768 pixels wide
- **THEN** the header keeps the same height

#### Scenario: Dashboard opened
- **WHEN** the User opens the list of sites
- **THEN** the header shows only the application name and the User's session, and the list appears as before
