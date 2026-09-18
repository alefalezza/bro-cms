## 1. Bro configuration validation

- [x] 1.1 Implement a shared `/bro/config.json` validator that accepts the minimum open contract and resolves an omitted production branch to `main`; verify focused tests cover valid required fields, extra properties, default branch, malformed JSON, missing fields, and invalid values.
- [x] 1.2 Use the shared validator wherever a repository is recognized as a configured Bro site; verify repository filtering excludes JSON that fails the contract.

## 2. Verification

- [x] 2.1 Run the focused configuration and repository tests; verify all pass.
- [x] 2.2 Run the project test suite, lint, and production build; verify each succeeds.
