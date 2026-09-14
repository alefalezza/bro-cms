## 1. Canonical Configuration Path

- [x] 1.1 Replace every runtime lookup of root-level `bro.config.json` with `/bro/config.json`; verify configured repositories are recognized only when the new file contains valid JSON.
- [x] 1.2 Remove root-level `bro.config.json` compatibility and verify a non-empty repository containing only the legacy path is excluded.

## 2. Repository Layout Documentation

- [x] 2.1 Update repository and domain documentation to identify `/bro/config.json` and reserve `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/`; verify no documentation claims schemas or behavior for deferred files.

## 3. Verification

- [x] 3.1 Update typed mock tests for configured, legacy-only, empty, and unconfigured repositories; verify tests assert observable eligibility outcomes.
- [x] 3.2 Run complete test suite, lint, and production build; verify all commands succeed.
