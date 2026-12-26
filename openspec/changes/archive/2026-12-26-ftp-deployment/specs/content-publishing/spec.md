# Spec Delta

## MODIFIED Requirements

### Requirement: Deployment result
After publishing, the system SHALL show whether GitHub Actions is waiting, running, successful, or failed, with a link to the run and, when the destination is known, to the Site at its public address. It SHALL let the User restart a failed run. Setup advice SHALL match the destination.

#### Scenario: Deployment fails
- **WHEN** a run for the published commit fails
- **THEN** the system reports the failure, links to its details, and offers to restart it

#### Scenario: FTP deployment fails
- **WHEN** a run of a Site published through FTP fails
- **THEN** the system suggests checking server, directory, and credentials, and links to the settings

#### Scenario: No workflow
- **WHEN** no run exists for the published commit
- **THEN** the system states that the content is on GitHub and that no deployment was detected
