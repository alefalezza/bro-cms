# Spec Delta

## ADDED Requirements

### Requirement: Format of formatted texts
A `markdown` field SHALL contain text in GitHub Flavored Markdown, converted to HTML by the Site. The CMS SHALL write only Markdown in it, and SHALL store no other representation of the text. A `longtext` field SHALL contain plain text, without formatting. Every multiline text of the sections that Bro installs SHALL be a `markdown` field, and their components SHALL show its formatting.

#### Scenario: Text written by hand
- **WHEN** a developer writes Markdown in the file of a Page
- **THEN** the CMS can edit it and the Site shows it, without a conversion of the file

#### Scenario: Card with a formatted text
- **WHEN** the User writes a bold word and a link in the text of a card, in a Site activated with these definitions
- **THEN** the Site shows the bold word and the link, without symbols

#### Scenario: Site activated earlier
- **WHEN** a Site declares the text of its cards as `longtext`
- **THEN** the CMS shows a plain field, and the Site shows exactly what was written

#### Scenario: Text written in the CMS
- **WHEN** the User formats a text in the CMS
- **THEN** the file of the Page contains readable Markdown, and Sites already activated show it without an update
