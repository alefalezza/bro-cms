# Spec Delta

## ADDED Requirements

### Requirement: Collapsed sidebar
Every section of the sidebar SHALL have an icon. When a Site opens, the sidebar SHALL show only the icons and the counters. While the pointer or the keyboard focus is on it, the sidebar SHALL open over the content and show the names, without moving the content. On a touch screen a tap SHALL NOT open it. The names SHALL always be available to assistive technologies.

#### Scenario: Site opened
- **WHEN** the User opens a configured Site
- **THEN** the sidebar shows the icons without the names, and the content uses the space

#### Scenario: Pointer on the sidebar
- **WHEN** the pointer moves onto the sidebar and then leaves it
- **THEN** the names appear over the content and then disappear, and the content does not move

#### Scenario: Tap on a tablet
- **WHEN** the User taps an icon on a touch screen
- **THEN** the section opens and the sidebar still shows only the icons

#### Scenario: Counter without names
- **WHEN** the names are hidden and there are unpublished changes
- **THEN** their number appears on the icon of Publishing

### Requirement: Sidebar kept open
A button at the bottom of the screen SHALL keep the sidebar open, beside the content, or reduce it again. This choice SHALL hold while the User moves between the sections.

#### Scenario: Sidebar kept open
- **WHEN** the User presses the button at the bottom of the screen and opens another section
- **THEN** the names stay visible and the content makes room for them

#### Scenario: Sidebar reduced
- **WHEN** the sidebar is kept open and the User presses the button again
- **THEN** the sidebar shows only the icons

### Requirement: Groups of sections
A line SHALL separate the sections for the contents (Pages, Menu, and Redirect) from those for the configuration of the Site (Languages and Publishing).

#### Scenario: Sidebar shown
- **WHEN** a configured Site is open
- **THEN** a line appears between Redirect and Languages

## MODIFIED Requirements

### Requirement: Narrow screens
When the window has no room for a sidebar beside the content, the system SHALL show the icons of the same sections above the content, always visible without opening a menu. There the sections SHALL NOT open and the button that keeps them open SHALL NOT appear; the names SHALL be available as tooltips and to assistive technologies. No site screen SHALL require horizontal page scrolling at a width of 320 pixels.

#### Scenario: Telephone
- **WHEN** the User opens a configured Site on a telephone
- **THEN** the icons of the sections and their counters appear above the content, which uses the full width
