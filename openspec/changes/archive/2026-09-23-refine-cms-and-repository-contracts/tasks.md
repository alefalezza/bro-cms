# Tasks

## 1. Repository classification and page-local listing

- [x] 1.1 Reuse the existing Bro configuration validator while ensuring a present configuration that fails it is not treated as an unconfigured repository; verify focused tests cover valid config, present-invalid config, absent config, empty repositories, and README-only repositories.
- [x] 1.2 Keep the proof-of-concept repository listing scoped to its currently requested API page and isolate request failures from the rest of the application; verify the first-page failure shows an error and retry action while the application remains usable.

## 2. Browser logout cleanup

- [x] 2.1 Invalidate the authenticated token/session, send the existing Worker logout/invalidation command, and make a best-effort cleanup attempt for `bro_`-prefixed localStorage, sessionStorage, IndexedDB databases, Cache Storage caches, and Worker-owned authenticated state; verify logout returns to sign-in even when cleanup operations fail.
- [x] 2.2 Preserve unrelated browser data and keep cleanup failures non-fatal; verify public logout/authentication tests cover token invalidation, Bro-owned cleanup attempts, unrelated data preservation, and continued application usability.

## 3. CMS extension preservation

- [x] 3.1 Update CMS domain types and parsing to retain unknown properties as arbitrary JSON values while continuing to validate required fields; verify nested extensions in page-index entries, page documents, metadata, content, menus, and navigation nodes survive parse/serialize round trips.
- [x] 3.2 Add regression tests proving recursive preservation of nested objects, arrays, nulls, booleans, numbers, and strings without adding new navigation constraints; verify existing invalid-contract tests remain rejecting invalid required fields.

## 4. Verification

- [x] 4.1 Run focused repository, authentication, browser-cleanup, and CMS tests and verify all new success and failure scenarios pass.
- [x] 4.2 Run the complete project test suite, lint, and production build and verify each command succeeds.
