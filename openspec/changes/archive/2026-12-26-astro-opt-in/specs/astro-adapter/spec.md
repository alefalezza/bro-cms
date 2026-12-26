# Spec Delta

## Purpose

Convert Bro content into standard Astro output during development and deployment.

## ADDED Requirements

### Requirement: Build-time transformation
The installed adapter SHALL transform Bro Pages and Menus into standard Astro routes and component properties during `astro dev` and `astro build`. The published output SHALL require neither Bro CMS nor GitHub API access.

#### Scenario: Bro Page built
- **WHEN** `/bro/pages/chi-siamo.json` is valid and the Site is built
- **THEN** the output contains `/chi-siamo/` as static HTML

#### Scenario: Home page
- **WHEN** `/bro/pages/index.json` exists and the developer has no home page
- **THEN** the output contains it at the Site root

#### Scenario: Site without Bro content
- **WHEN** no Bro Pages or Menus exist
- **THEN** the build succeeds with the developer pages

### Requirement: Developer precedence
A page written by a developer SHALL take precedence over a Bro Page with the same path.

#### Scenario: Same path
- **WHEN** a developer page and a Bro Page both use `/contatti/`
- **THEN** the output contains the developer page

### Requirement: Developer-defined rendering
Each section SHALL be rendered by an Astro component associated with its type. Developers SHALL be able to change components, add section types, and embed a Bro area in their own page.

#### Scenario: Embedded area
- **WHEN** a developer page includes one area of a Bro Page
- **THEN** its sections are rendered in order inside the developer page

### Requirement: No added dependencies
The adapter SHALL work with the dependencies already installed by the Astro project.

#### Scenario: Locked installation
- **WHEN** the workflow installs dependencies from the unchanged lockfile and builds
- **THEN** both operations succeed

### Requirement: Invalid content stops the build
The adapter SHALL validate content before rendering and SHALL identify the invalid file and field.

#### Scenario: Unknown section type
- **WHEN** a Page contains a section type that is not declared
- **THEN** the build fails and names the Page and type
