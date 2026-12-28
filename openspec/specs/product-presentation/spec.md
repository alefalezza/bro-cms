# product-presentation Specification

## Purpose

Let people who manage or develop static sites understand in a short time what Bro is, whether it suits them, and how to start, before connecting an account.

## Requirements

### Requirement: Presentation without a session
Without a session, the system SHALL show a page that presents Bro, at whatever address it was opened. With a session it SHALL show the page only at the address of the presentation, and not even briefly at the others while the saved token is being checked.

#### Scenario: First visit
- **WHEN** a person without a session opens Bro
- **THEN** the presentation appears, and no token is requested until they choose to connect

#### Scenario: Return with a saved token
- **WHEN** a User with a saved token opens Bro
- **THEN** the list of sites opens without showing the presentation

#### Scenario: Address of a Site
- **WHEN** a person without a session opens the address of a Page editor and then connects
- **THEN** the presentation appears first, and that editor opens after the connection

### Requirement: Address of the presentation
The presentation SHALL have its own address, which works with and without a session and does not depend on GitHub. With a session, a link to the list of sites SHALL take the place of the buttons to connect.

#### Scenario: Connected User
- **WHEN** a User with a session opens the address of the presentation
- **THEN** the same contents appear, with "Vai ai tuoi siti" in place of "Connetti GitHub", and the session continues

#### Scenario: Connection from the presentation
- **WHEN** a person without a session connects at the address of the presentation
- **THEN** the list of sites opens

#### Scenario: GitHub unavailable
- **WHEN** a User with a session opens the presentation while GitHub cannot be reached
- **THEN** the presentation appears

### Requirement: Contents of the presentation
The page SHALL say, in this order: what Bro is and for whom; that it is simple, free, secure, private, and open source, with one concrete reason for each; how it works, in three steps; what it offers to those who manage contents and to those who develop the site. Before the User connects, it SHALL state that a GitHub account is needed and that sites are built with Astro.

#### Scenario: Top of the page
- **WHEN** the page opens on a computer or a telephone
- **THEN** what Bro is, that it is free, and the button to connect are visible without scrolling

#### Scenario: Reading only the headings
- **WHEN** a person reads only the headings
- **THEN** they learn the five qualities and the three steps

### Requirement: Accurate claims
Every claim of the page SHALL describe behavior that Bro has. Where a benefit depends on a condition, the page SHALL state the condition beside it.

#### Scenario: Cost
- **WHEN** the page says that publishing is free
- **THEN** it states that this applies to GitHub Pages with a public repository

#### Scenario: Token
- **WHEN** the page describes security
- **THEN** it says that the token is limited to the repositories chosen by the User and stays in their browser

### Requirement: No contact with third parties
Before the User connects, the page SHALL NOT send requests to servers other than the one that hosts Bro, and SHALL NOT store cookies or collect statistics.

#### Scenario: Page opened
- **WHEN** a person opens the page and reads it to the end
- **THEN** the browser contacts only the server that hosts Bro

### Requirement: Links of the presentation
The page SHALL lead to the user guide at its top, to the license where it says that Bro is open source, to the website of Astro wherever it names it, and to the source code on GitHub in the footer. They SHALL open in a new browser tab.

#### Scenario: Guide selected
- **WHEN** a person selects the guide at the top of the page
- **THEN** the guide opens in a new tab and the presentation stays open

### Requirement: Appearance of the presentation
The page SHALL take its colors, shapes, and typeface from the Bro logo. It SHALL be usable at a width of 320 pixels without horizontal scrolling, and with only the keyboard. Its illustrations SHALL NOT carry information that is missing from the text.

#### Scenario: Telephone
- **WHEN** the page opens at a width of 320 pixels
- **THEN** all its parts are in one column and nothing is cut off

#### Scenario: Reduced motion requested
- **WHEN** the system of the person asks to reduce motion
- **THEN** the illustration appears complete and still

#### Scenario: Screen reader
- **WHEN** a person browses the page by headings
- **THEN** the headings form an ordered outline and the illustrations are ignored

### Requirement: Description for search engines and shared links
The document of the application SHALL declare a title and a description in Italian that say what Bro is, available without running scripts.

#### Scenario: Link shared
- **WHEN** a service reads the address of Bro without running scripts
- **THEN** it finds the title and the description of the product
