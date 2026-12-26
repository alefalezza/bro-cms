# Spec Delta

## MODIFIED Requirements

### Requirement: Section sidebar
The system SHALL show the Pages, Menu, Redirect, and Publishing sections of a configured Site in a sidebar beside the content, instead of tabs. The sidebar SHALL be present on every screen of the Site, SHALL remain visible while the content scrolls, and SHALL identify the current section visually and to assistive technologies.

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
The sidebar SHALL show the number of unpublished changes beside Publishing, the number of menu problems beside Menu, and the number of redirects to correct beside Redirect. It SHALL omit a counter that is zero.

#### Scenario: Unpublished change
- **WHEN** the User edits content in any section
- **THEN** the updated number of unpublished changes appears beside Publishing

#### Scenario: Menu problem
- **WHEN** a menu contains items to correct
- **THEN** their number appears beside Menu

#### Scenario: Nothing to report
- **WHEN** there are no unpublished changes, menu problems, or redirects to correct
- **THEN** the sidebar shows no counters

#### Scenario: Redirect problem
- **WHEN** two redirects have to be corrected
- **THEN** the number 2 appears beside Redirect
