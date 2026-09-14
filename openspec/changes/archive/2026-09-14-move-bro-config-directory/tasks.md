## 1. Canonical Configuration Path

- [x] 1.1 Use `/bro/config.json` for every runtime configuration lookup; verify configured repositories are recognized only when the file contains valid JSON.

## 2. Repository Layout Documentation

- [x] 2.1 Update repository and domain documentation to identify `/bro/config.json` and reserve `/bro/pages.json`, `/bro/pages/`, `/bro/navigation.json`, `/bro/redirects.json`, `/bro/assets.json`, and `/bro/assets/`; verify no documentation claims schemas or behavior for deferred files.

## 3. Verification

- [x] 3.1 Update typed mock tests for configured, empty, and unconfigured repositories; verify tests assert observable eligibility outcomes.
- [x] 3.2 Run complete test suite, lint, and production build; verify all commands succeed.
