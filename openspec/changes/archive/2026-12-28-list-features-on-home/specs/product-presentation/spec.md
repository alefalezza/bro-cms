# product-presentation Delta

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
- **THEN** they find pages, preview, menus, images, languages, several sites, search engines and redirects, drafts, publication, its destinations, history, security, privacy, installation, and open source

### Requirement: Links of the presentation
The page SHALL lead to the user guide at its top, to the license where it says that Bro is open source, to the website of Astro wherever it names it, and to the source code on GitHub in the footer and where it invites people to contribute. They SHALL open in a new browser tab.

#### Scenario: Guide selected
- **WHEN** a person selects the guide at the top of the page
- **THEN** the guide opens in a new tab and the presentation stays open

#### Scenario: Contribution
- **WHEN** a person selects the invitation to contribute
- **THEN** the source code opens on GitHub in a new tab

### Requirement: Appearance of the presentation
The page SHALL take its colors, shapes, and typeface from the Bro logo. It SHALL be usable at a width of 320 pixels without horizontal scrolling, and with only the keyboard. Each of the five reasons SHALL have a color of its own, derived from one of the five colors of the logo. Consecutive sections SHALL have different layouts. The blocks of the features SHALL have the same color and, side by side, the same size. Its illustrations SHALL NOT carry information that is missing from the text.

#### Scenario: Telephone
- **WHEN** the page opens at a width of 320 pixels
- **THEN** all its parts are in one column, except the row of reasons, and no text is cut off without a way to reach it

#### Scenario: Reduced motion requested
- **WHEN** the system of the person asks to reduce motion
- **THEN** the illustration appears complete and still, and the reasons change without sliding

#### Scenario: Screen reader
- **WHEN** a person browses the page by headings
- **THEN** the headings form an ordered outline and the illustrations are ignored

## ADDED Requirements

### Requirement: Carousel of the reasons
The five reasons SHALL appear in a row that scrolls sideways, by touch, with the keyboard, and with two buttons, "Motivo precedente" and "Motivo successivo". The row SHALL NOT move by itself and SHALL NOT show a scrollbar. Part of a following reason SHALL be visible at the start, and all reasons SHALL be available to assistive technologies without using the buttons.

#### Scenario: Next reason
- **WHEN** a person selects "Motivo successivo"
- **THEN** the row moves by one reason

#### Scenario: Quick selections
- **WHEN** a person selects a button again while the row is still moving
- **THEN** every selection moves the row by one more reason

#### Scenario: End of the row
- **WHEN** the last reason is completely in view and the person selects "Motivo successivo"
- **THEN** the row returns to the first reason

#### Scenario: Start of the row
- **WHEN** the first reason is in view and the person selects "Motivo precedente"
- **THEN** the row moves to the last reason
