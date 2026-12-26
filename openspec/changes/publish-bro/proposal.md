# Proposal

## Why

Bro works on GitHub Pages, but nothing publishes it there.

## What Changes

- Add a GitHub Actions workflow that checks Bro, builds it, and publishes it to GitHub Pages after every push to `master`.

## Capabilities

### New Capabilities

- `bro-publishing`: how the application itself, not the Sites it manages, is published.

### Modified Capabilities

None.

## Impact

- New file `.github/workflows/deploy.yml`; no change to the application.
- GitHub Pages must be enabled once in the repository, with GitHub Actions as its source.
