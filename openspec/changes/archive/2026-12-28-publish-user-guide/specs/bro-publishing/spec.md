## ADDED Requirements

### Requirement: Publication of the guide
Every publication of Bro SHALL include the user guide of the same commit, in the directory `documentation/` below the address of Bro. When the guide cannot be built, nothing SHALL be published.

#### Scenario: Chapter changed
- **WHEN** a commit that changes only a chapter reaches `master`
- **THEN** the guide online shows the new text and Bro still works

#### Scenario: Guide with a broken link
- **WHEN** a commit contains a link of the guide without destination
- **THEN** nothing is published and the previous versions of Bro and of the guide stay online
