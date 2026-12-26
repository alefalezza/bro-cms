# Spec Delta

## MODIFIED Requirements

### Requirement: Guided token creation
The system SHALL guide the User through creating a GitHub fine-grained personal access token and SHALL link to GitHub's form with name, description, non-expiring lifetime, and these repository permissions prefilled: Metadata read, Contents write, Workflows write, Actions write, Secrets write. The system SHALL instruct the User to select only the repositories Bro will manage. A token without the Secrets permission SHALL remain usable for everything except saving FTP credentials.

#### Scenario: User opens the token form
- **WHEN** the User follows the token creation link
- **THEN** GitHub shows the form with the Bro CMS name, description, lifetime, and permissions prefilled

#### Scenario: Token created earlier
- **WHEN** the User is connected with a token without the Secrets permission
- **THEN** Pages, menus, redirects, and publishing work as before
