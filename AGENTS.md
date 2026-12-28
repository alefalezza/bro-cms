# Agent Instructions

## GitHub API

- MUST invoke GitHub APIs through the `@octokit/rest` SDK (Octokit). Do not use direct `fetch` calls to GitHub APIs or `raw.githubusercontent.com` URLs.

## Package Manager

- MUST use pnpm for dependencies and scripts of this repository. Do not use npm or Yarn, and do not add their lockfiles.

## Tests

- MUST add or update tests for every behavior change and bug fix.
- Tests MUST prove observable behavior through public APIs, ports, or user-visible UI outcomes.
- Tests MUST be meaningful: cover successful behavior, relevant failure behavior, and regressions introduced by changed code.
- Tests MUST be minimal: add only cases needed to prove changed behavior; do not test implementation details or component structure.
- Tests MUST be explicit: test names state scenario and expected outcome; fixtures expose only data relevant to the scenario.
- Tests MUST be maintained with production changes. Update or remove stale tests in same change.
- Tests MUST isolate external dependencies with mocks. Mocks MUST be minimal, test-relevant, and maintained with the behavior they represent.
- Mocks SHOULD use types from the production code or authoritative API documentation. Do not use untyped mock payloads when an applicable type exists.
- MUST run relevant tests after changes, then run project test suite, lint, and production build when available. Report unavailable verification commands and reason.

## Specifications

- Specifications MUST be rigorous and, where useful, include exhaustive UML diagrams in Mermaid format that explain system behavior.
- Specifications MUST include example code where needed to clarify intended behavior or integration.

## Code Quality

- Code MUST contain minimal English comments where they reduce reader cognitive load.
- After every task and successful test execution, MUST launch a sub-agent to perform a complete code review. The review MUST identify all logic errors and unclear code.
