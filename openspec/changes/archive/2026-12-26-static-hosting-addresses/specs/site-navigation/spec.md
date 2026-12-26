## ADDED Requirements

### Requirement: Addresses on static hosting
Every screen SHALL have its own address, which can be reloaded, saved, and shared. The application SHALL work on a server that only serves existing files, such as GitHub Pages, and in any folder of it.

#### Scenario: Screen reloaded
- **WHEN** the User reloads the editor of a Page on GitHub Pages
- **THEN** the same editor opens

#### Scenario: Application in a folder
- **WHEN** Bro is published at `https://account.github.io/bro-cms/`
- **THEN** all of its functions work, including the preview

#### Scenario: Browser history
- **WHEN** the User goes back in the browser
- **THEN** the previous screen opens
