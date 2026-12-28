# user-documentation Specification

## Purpose

Let people who are not Bro developers learn to connect, edit, publish, and customize a Site from a guide kept with the code.

## Requirements

### Requirement: User guide
The repository SHALL contain under `doc/` a guide in Italian that explains how to connect GitHub, set up a Site, edit Pages, Menus, and Redirects, publish, choose the destination, customize sections, and solve common problems. It SHALL describe only behavior that Bro has, and SHALL name buttons and messages as Bro shows them.

#### Scenario: First use
- **WHEN** a developer who has never used Bro follows the guide from the first chapter
- **THEN** they can set up a Site, change a Page, and publish it

### Requirement: Portable format
The guide SHALL consist of one index and one Markdown file for each chapter, linked with relative links, readable on GitHub without any build.

#### Scenario: Reading on GitHub
- **WHEN** a reader opens `doc/README.md` on GitHub
- **THEN** every chapter is reachable through its links

### Requirement: Guide website
The guide SHALL also be published as a website, built from the Markdown files in `doc/` without changing them. It SHALL have an address for each chapter, the list of chapters in their order, search in their text, and an interface in Italian. It SHALL NOT load anything from other servers.

#### Scenario: Chapter opened directly
- **WHEN** a reader opens or reloads the address of a chapter
- **THEN** that chapter is shown, with the list of the others

#### Scenario: Search
- **WHEN** a reader searches for a word of a chapter
- **THEN** the results lead to the part of the guide that contains it

#### Scenario: Chapter added
- **WHEN** a numbered Markdown file is added to `doc/`
- **THEN** it appears in the list of chapters, in the order of its number, with its first heading as title

### Requirement: Links of the guide
Links between chapters, to their headings, and to the index SHALL lead to the same content on GitHub and on the website. The build of the website SHALL fail and name the link when its destination does not exist or when the link would work only on the website.

#### Scenario: Heading with an accent
- **WHEN** a reader follows a link to "Un sito in più lingue" in another chapter
- **THEN** the page opens at that heading, on GitHub and on the website

#### Scenario: Link to the index
- **WHEN** a reader follows a link to `README.md` on the website
- **THEN** the index opens

#### Scenario: Link that works only on the website
- **WHEN** a chapter contains a link that starts with `/`, leads to `index.md`, or names a chapter without `.md`
- **THEN** the build fails and names the link

#### Scenario: Heading renamed
- **WHEN** a heading changes and a link still names the previous one
- **THEN** the build fails and names the chapter and the link

### Requirement: Guide without a connection
After a complete visit to Bro or to the guide, all chapters and the search SHALL work without a connection. A reader who has never opened Bro SHALL obtain the same offline copy from the guide.

#### Scenario: Chapter never opened before
- **WHEN** a reader without a connection opens a chapter for the first time
- **THEN** the chapter appears

#### Scenario: Search offline
- **WHEN** a reader without a connection searches for a word of the guide
- **THEN** the results appear and can be opened

### Requirement: Explanation of the application
The guide SHALL explain how to install Bro on a computer and on a telephone, what works without a connection, and how a new version arrives.

#### Scenario: User on a telephone
- **WHEN** a User looks for how to put Bro on the home screen
- **THEN** the guide describes the steps for Android and for iPhone, and says that on iPhone the token has to be entered again
