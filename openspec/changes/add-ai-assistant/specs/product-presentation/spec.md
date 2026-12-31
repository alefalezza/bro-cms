# Spec Delta

## MODIFIED Requirements

### Requirement: Contents of the presentation
The page SHALL say, in this order: what Bro is and for whom; that it is simple, free, secure, private, and open source, with one concrete reason for each; how it works, in three steps; its features, each with a title and a short explanation; what it offers to those who manage contents and to those who develop the site. Before the User connects, it SHALL state that a GitHub account is needed and that sites are built with Astro.

#### Scenario: Top of the page
- **WHEN** the page opens on a computer or a telephone
- **THEN** what Bro is, that it is free, and the button to connect are visible without scrolling

#### Scenario: Reading only the headings
- **WHEN** a person reads only the headings
- **THEN** they learn the five qualities, the three steps, and the names of the features

#### Scenario: Looking for a feature
- **WHEN** a person reads the list of features
- **THEN** they find pages, preview, menus, images, languages, several sites, search engines and redirects, drafts, publication, its destinations, history, security, privacy, installation, the optional assistant, and open source

### Requirement: Accurate claims
Every claim of the page SHALL describe behavior that Bro has. Where a benefit depends on a condition, the page SHALL state the condition beside it.

#### Scenario: Cost
- **WHEN** the page says that publishing is free
- **THEN** it states that this applies to GitHub Pages with a public repository

#### Scenario: Token
- **WHEN** the page describes security
- **THEN** it says that the token is limited to the repositories chosen by the User and stays in their browser

#### Scenario: Privacy with the assistant
- **WHEN** the page says that drafts stay in the browser or that Bro talks only to GitHub
- **THEN** it states beside it that, if the User turns on the assistant, what the assistant reads goes to the provider chosen by the User

#### Scenario: Assistant
- **WHEN** the page describes the assistant
- **THEN** it says that it is optional and needs an account with a provider, which can have a cost, or a program on the computer
