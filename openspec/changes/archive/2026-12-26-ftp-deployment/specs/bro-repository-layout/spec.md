# Spec Delta

## ADDED Requirements

### Requirement: Deployment files
The optional `deployment` property of `/bro/config.json` SHALL describe the destination of the Site; when it is missing, the destination SHALL be GitHub Pages. Bro SHALL manage `/bro/deploy/` and SHALL generate `/.github/workflows/bro-deploy.yml`. Changing the destination SHALL preserve every other property of the configuration.

#### Scenario: Unknown property in the configuration
- **WHEN** a developer added a property to the configuration and the User changes the destination
- **THEN** the property is preserved

#### Scenario: Invalid deployment settings
- **WHEN** a developer leaves `deployment` invalid
- **THEN** content stays editable, the system explains the problem, and the User can save new settings
