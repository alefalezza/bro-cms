# Spec Delta

## ADDED Requirements

### Requirement: Button of the assistant
After its sections, the navigation of a Site SHALL show a button named "Assistente" that opens and closes the assistant, and SHALL tell assistive technologies whether it is open. The button SHALL follow the same rules as the sections for its icon and its name, but SHALL NOT be shown as the current section.

#### Scenario: Narrow window
- **WHEN** the window is 320 pixels wide
- **THEN** the button appears as an icon beside those of the sections, without horizontal scrolling

#### Scenario: Assistant open
- **WHEN** the assistant is open beside the list of Pages
- **THEN** "Pagine" remains the current section
