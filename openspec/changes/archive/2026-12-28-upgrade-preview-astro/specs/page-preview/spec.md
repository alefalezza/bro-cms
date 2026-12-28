## ADDED Requirements

### Requirement: Astro version of the preview
The preview SHALL render with the runtime of the Astro major version that new Sites receive.

#### Scenario: New Site
- **WHEN** the User opens the preview of a Site just created by Bro
- **THEN** its Page is rendered by the same major version of Astro that builds it

#### Scenario: Features of a static build
- **WHEN** a component uses the logger or the cache of Astro
- **THEN** the preview shows the Page

#### Scenario: Line breaks between elements
- **WHEN** a component writes two elements on two lines
- **THEN** the preview shows them without a space between them, as the build does
