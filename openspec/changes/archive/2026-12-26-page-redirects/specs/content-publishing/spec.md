# Spec Delta

## MODIFIED Requirements

### Requirement: Single-commit publishing
The system SHALL publish all changes in one commit on the current default-branch head, without forcing the branch, and only when changed content is valid. It SHALL NOT modify files outside `bro/pages/`, `bro/navigation.json`, `bro/redirects.json`, and `public/images/`, except to add missing files that support redirects when it publishes redirects. It SHALL name those files before the User publishes.

#### Scenario: Changes published
- **WHEN** the User publishes valid changes
- **THEN** one commit contains all of them and the drafts are removed

#### Scenario: Edit saved in another tab during publishing
- **WHEN** another tab saves a newer edit while a commit is being written
- **THEN** the newer edit is kept as an unpublished change

#### Scenario: Publishing fails
- **WHEN** GitHub rejects the commit
- **THEN** all drafts are kept and the reason is shown

#### Scenario: First redirect of a Site activated earlier
- **WHEN** the User publishes a redirect and the Site lacks the files that support redirects
- **THEN** the same commit adds them, and the redirect works after the deployment

#### Scenario: Support file already present
- **WHEN** a file that supports redirects exists, even if a developer changed it
- **THEN** publishing leaves it unchanged
