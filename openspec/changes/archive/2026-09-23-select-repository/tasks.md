## 1. Repository classification

- [x] 1.1 Replace size-based eligibility with a pure default-branch classifier that recognizes valid Bro configuration, empty branches, and root README-only branches; verify focused tests cover configured, empty, case-insensitive README-only, additional-content, malformed-config, and non-default-branch cases.
- [x] 1.2 Define the narrow GitHub repository-inspection port needed by that classifier, including default-branch tree and configuration reads; verify port-contract tests use typed GitHub fixtures.
- [x] 1.3 Implement the Octokit GitHub adapter for default-branch inspection and configuration reads; verify adapter tests isolate Octokit and cover success and GitHub read failure.

## 2. Repository flow

- [x] 2.1 Update authenticated repository listing to show only configured and initializable results from the classifier; verify the repository-list UI shows empty and README-only initialization candidates and omits unsupported repositories.
- [x] 2.2 Reclassify a repository when it is selected and prevent Site or Setup entry if it became unsupported; verify the public selection flow rejects a repository whose default branch changed after listing.
- [x] 2.3 Route configured-Site selection to its empty index page; verify the UI routes there after a configured repository click.
- [x] 2.4 Move repository orchestration and GitHub calls behind the Worker-facing application API, leaving React with presentation-ready outcomes only; verify the public Worker API returns classification outcomes without GitHub payloads.

## 3. Logout cleanup

- [x] 3.1 Add one Bro-owned browser-data cleanup operation for credential, repository/branch selection, cache, pending overlays, and authenticated Worker state; verify it removes Bro-owned records without clearing unrelated browser-storage keys.
- [x] 3.2 Route logout through the cleanup operation; verify the logout UI returns to sign-in and a reload cannot restore Bro session or workspace state.

## 4. Verification

- [x] 4.1 Run the focused authentication, repository, Worker, and UI tests; verify all pass.
- [x] 4.2 Run the project test suite, lint, and production build; verify each succeeds.
