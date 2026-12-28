# Spec Delta

## MODIFIED Requirements

### Requirement: Dashboard unchanged
Apart from its header, the dashboard SHALL keep its current content, order, and behavior, and SHALL follow the visual style of the other screens. Where the header of a Site fits in one row, the dashboard header SHALL have the same height. It SHALL show neither the sidebar nor the identity of a Site in the header.

#### Scenario: Header height
- **WHEN** the User moves between the dashboard and a Site in a window at least 768 pixels wide
- **THEN** the header keeps the same height

#### Scenario: Dashboard opened
- **WHEN** the User opens the list of sites
- **THEN** the header shows only the Bro logo, the link to the guide, and the User's session, and the list shows the same information in the same order as before
