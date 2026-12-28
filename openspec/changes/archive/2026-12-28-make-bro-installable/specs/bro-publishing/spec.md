# Spec Delta

## ADDED Requirements

### Requirement: Publication of the offline copy
Every publication SHALL include the list of all the files that Bro and the guide need without a connection, taken from the builds of the same commit. When a file cannot be included, or the guide has not been built, nothing SHALL be published. Browsers that already have an offline copy SHALL download only the files that changed.

#### Scenario: Chapter changed
- **WHEN** a commit that changes only a chapter reaches `master`
- **THEN** browsers with an offline copy receive a new version and do not download the libraries of Bro again

#### Scenario: Guide missing
- **WHEN** the offline copy is prepared before the guide has been built
- **THEN** the command fails and says which build is missing

#### Scenario: File too large
- **WHEN** a file is larger than the accepted size
- **THEN** the command fails and names the file, and the previous version stays online
