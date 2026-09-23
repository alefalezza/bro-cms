# Tasks

## 1. Repository initialization API

- [x] 1.1 Add an initialization operation to the repository inspector/application boundary that revalidates the selected repository and verifies tests refuse unsupported or changed repositories.
- [x] 1.2 Implement GitHub creation of `/bro/config.json` on the repository default branch with UTF-8 Base64 JSON and conflict-safe create semantics; verify adapter tests cover the exact path, branch, payload, and GitHub failures.
- [x] 1.3 Generate the minimal configuration from repository metadata with `version: "1.0.0"`, repository name as `websiteName`, `framework: "astro"`, and repository default branch as `productionBranch`; verify no user input is required and invalid repository metadata cannot issue a write.
- [x] 1.4 Expose initialization through the Worker client/server boundary and verify successful and failed requests resolve or reject without leaking credentials into the UI layer.

## 2. Setup and project index UI

- [x] 2.1 Replace the placeholder Setup page with the empty-repository message, initialization CTA, loading state, retryable error state, and no configuration form; verify the CTA label and observable states.
- [x] 2.2 Connect Setup submission to initialization and navigate to the existing empty configured Site index only after successful creation; verify revalidation or GitHub failures remain on Setup.
- [x] 2.4 Verify initialization preserves an existing README and creates no CMS, navigation, redirect, or asset files through mocked GitHub contents calls.

## 3. Verification

- [x] 3.1 Add focused tests for repository application, Worker messaging, Setup UI success/failure, CTA retry, revalidation, configuration-file creation, and routing to the existing empty index.
- [x] 3.2 Run the complete project test suite, lint, and production build and verify each command succeeds.
