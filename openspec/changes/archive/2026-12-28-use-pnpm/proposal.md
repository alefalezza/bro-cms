# Proposal

## Why

Bro is developed with npm, but the project is moving to pnpm. Two lockfiles would describe different versions, and the README does not explain how to work on Bro.

## What Changes

- Use pnpm for the dependencies and scripts of this repository and remove `package-lock.json`.
- Declare the version of pnpm in `package.json`, for developers and GitHub Actions.
- Use pnpm in the workflow that publishes Bro.
- Describe installation, commands, and rules in the README, and state the package manager in `AGENTS.md`.

## Capabilities

### New Capabilities

- `development-environment`: tools and commands to work on Bro itself.

### Modified Capabilities

None.

## Impact

- `package.json`, `pnpm-lock.yaml`, `.github/workflows/deploy.yml`, `README.md`, and `AGENTS.md`.
- `pnpm-lock.yaml` was resolved again, so some dependencies move to newer versions within the ranges of `package.json`.
- Sites managed with Bro are not affected: they keep their own package manager.
