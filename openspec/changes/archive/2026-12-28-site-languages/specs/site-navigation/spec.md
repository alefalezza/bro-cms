# Spec Delta

## MODIFIED Requirements

### Requirement: Section sidebar
The system SHALL show the Pages, Menu, Redirect, Languages, and Publishing sections of a configured Site in a sidebar beside the content, instead of tabs. The sidebar SHALL be present on every screen of the Site, SHALL remain visible while the content scrolls, and SHALL identify the current section visually and to assistive technologies.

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
