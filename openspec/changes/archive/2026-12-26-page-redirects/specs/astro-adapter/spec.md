# Spec Delta

## ADDED Requirements

### Requirement: Static redirects
The installed adapter SHALL turn each redirect into a static page that immediately leads the browser to the destination and contains a link to it. It SHALL include the base path of the Site in destinations inside the Site. It SHALL work with static hosting alone and SHALL require no change to the Astro configuration.

#### Scenario: Old address opened
- **WHEN** a visitor opens the old address of a redirect on the published Site
- **THEN** the browser opens the destination

#### Scenario: Site below a base path
- **WHEN** the Site is published at `/demo/` and a redirect leads to the Page `azienda`
- **THEN** the destination is `/demo/azienda/`

#### Scenario: Pages with a prefix
- **WHEN** Bro Pages have a prefix and the old address is outside it
- **THEN** the redirect works

#### Scenario: Site without redirects
- **WHEN** `/bro/redirects.json` does not exist
- **THEN** the build succeeds and contains no redirect

## MODIFIED Requirements

### Requirement: Developer precedence
A page written by a developer SHALL take precedence over a Bro Page or a redirect with the same path, also when a dynamic route produces it. A Bro Page SHALL take precedence over a redirect.

#### Scenario: Same path
- **WHEN** a developer page and a Bro Page both use `/contatti/`
- **THEN** the output contains the developer page

#### Scenario: Redirect at the address of a dynamic page
- **WHEN** a developer route `[...slug].astro` produces `/guida/` and a redirect uses the same address
- **THEN** the output contains the developer page

#### Scenario: Redirect at the address of a Bro Page
- **WHEN** a Bro Page and a redirect use the same address
- **THEN** the output contains the Bro Page
