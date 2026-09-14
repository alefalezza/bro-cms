## 1. Fine-Grained Token Sign-In

- [x] 1.1 Build GitHub's fine-grained token creation URL with Bro CMS name, description, `expires_in=none`, and `contents=write`; verify generated URL parameters through focused tests.
- [x] 1.2 Update sign-in copy, token-creation link, placeholder, and instructions for selecting resource owner and Bro-managed repositories in GitHub; verify unauthenticated UI presents the prefilled link and write-permission repository-selection guidance.
- [x] 1.3 Update authentication validation to leave invalid, expired, revoked, and unsupported credentials unauthenticated with a user-visible error; verify through mocked GitHub error responses.

## 2. Credential Storage

- [x] 2.1 Persist successful authentication in local storage and restore it after a simulated browser restart; verify no remember-token control or session-only fallback remains.
- [x] 2.2 Remove persisted and legacy tokens on logout and startup migration; verify logout returns to sign-in with no stored credential.

## 3. Repository Authorization And Verification

- [x] 3.1 Classify accessible repositories with valid `bro.config.json` as configured and empty repositories as ready for initialization; exclude unconfigured non-empty repositories and verify each outcome through typed GitHub repository mocks.
- [x] 3.2 Add meaningful focused tests covering token-creation URL parameters, valid and invalid authentication, no repository access, persistent storage restoration, configured repositories, empty initialization candidates, and excluded unconfigured repositories; verify tests exercise observable behavior rather than implementation details.
- [x] 3.3 Run complete test suite, lint, and production build after implementation; verify all commands succeed.
