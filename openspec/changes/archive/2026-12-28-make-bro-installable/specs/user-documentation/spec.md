# Spec Delta

## ADDED Requirements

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
