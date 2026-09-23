# repository-empty-state Specification

## Purpose

Guide authenticated users to create a GitHub repository when Bro CMS finds no eligible repositories after loading completes.

## Requirements

### Requirement: Empty eligible-repository state
The system SHALL show an empty repository state when eligible-repository loading completes with zero results. The state SHALL state that no repositories are available, briefly explain that the User can create a repository on GitHub, and link to GitHub's new-repository page at `https://github.com/new`.

#### Scenario: No eligible repositories
- **WHEN** eligible-repository loading completes with zero results
- **THEN** the system shows the empty repository state instead of a loading indicator

#### Scenario: User creates a repository
- **WHEN** the User activates the create-repository link in the empty repository state
- **THEN** the system opens `https://github.com/new`
