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
