# bro-publishing Specification

## Purpose

Publish the Bro application itself, not the Sites it manages, only when its checks pass.

## Requirements

### Requirement: Publication of Bro
Every push to `master` SHALL check, build, and publish Bro to GitHub Pages. When several pushes arrive during a publication, only the latest SHALL need to be published. A failed check or build SHALL leave the published version unchanged. The workflow SHALL also be available for a manual run, which SHALL publish only from `master`.

#### Scenario: Push to master
- **WHEN** a commit that passes all checks reaches `master`
- **THEN** the new version is online

#### Scenario: Failed test
- **WHEN** a test fails
- **THEN** nothing is published and the previous version stays online

#### Scenario: Manual run on another branch
- **WHEN** a developer runs the workflow on a branch other than `master`
- **THEN** the branch is checked and built but not published

### Requirement: Minimal permissions
Only the job that publishes SHALL have permission to write to GitHub Pages, and it SHALL NOT run code of the project.

#### Scenario: Dependencies installed
- **WHEN** the workflow installs dependencies and runs tests
- **THEN** that job can only read the repository

### Requirement: Publication of the guide
Every publication of Bro SHALL include the user guide of the same commit, in the directory `documentation/` below the address of Bro. When the guide cannot be built, nothing SHALL be published.

#### Scenario: Chapter changed
- **WHEN** a commit that changes only a chapter reaches `master`
- **THEN** the guide online shows the new text and Bro still works

#### Scenario: Guide with a broken link
- **WHEN** a commit contains a link of the guide without destination
- **THEN** nothing is published and the previous versions of Bro and of the guide stay online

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
