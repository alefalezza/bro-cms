## Why

An empty eligible-repository result currently leaves the repository workspace blank, which can be mistaken for an unfinished load. Users need a clear next action when Bro CMS has no repositories to show.

## What Changes

- Show an explicit empty state after repository loading completes with no eligible repositories.
- Explain briefly how to create a GitHub repository and link directly to GitHub's repository-creation page.
- Isolate the empty state in a dedicated React component.

## Capabilities

### New Capabilities
- `repository-empty-state`: Guide authenticated users when no eligible repositories are available.

### Modified Capabilities

_None._

## Impact

- Repository-list UI and tests.
- New isolated React empty-state component.
