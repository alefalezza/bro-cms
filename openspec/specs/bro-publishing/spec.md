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
