# Tasks

## 1. Upload

- [x] 1.1 Write `site/bro/deploy/ftp.mjs` with `settings` and `upload`. Verify with tests against a real local FTP server: first upload, changed, unchanged, and deleted files, files of others in a shared directory, interrupted upload, unreadable list, wrong credentials, and FTPS.
- [x] 1.2 Generate the FTP workflow from the existing project commands. Verify with tests: package managers, address of the Site, and credentials given only to the upload step, in a separate job.

## 2. Settings and credentials

- [x] 2.1 Read and validate `deployment` in the configuration, preserving unknown properties. Verify with `broConfig.test.ts`.
- [x] 2.2 Encrypt and save secrets through Octokit. Verify with `octokitRepositoryInspector.test.ts`: the value can be decrypted with the private key, and a refusal is explained.
- [x] 2.3 Change the destination in one commit: secrets first, changed workflow confirmed, drafts untouched, return to GitHub Pages. Verify with tests of the deployment settings.
- [x] 2.4 Add the Secrets permission to the token link. Verify with `githubAuth.test.ts`.

## 3. Interface

- [x] 3.1 Add the destination form to Publishing, with validation, warnings, and confirmation. Verify with `ContentArea.test.tsx`.
- [x] 3.2 Explain a missing permission, with both ways to continue. Verify with `ContentArea.test.tsx`.
- [x] 3.3 Match the address of the Site and the advice to the destination. Verify with `ContentArea.test.tsx`.
- [x] 3.4 Check the form in a browser at 320, 768, and 1280 px and with the keyboard only.

## 4. Documentation and integration checks

- [x] 4.1 Update `CONTEXT.md` and `README.md`.
- [x] 4.2 Build sample Sites for a root and a directory address with Astro 5, 6, and 7, and upload them to a local FTP server with the steps of the workflow.
- [x] 4.3 Run `npm test`, `npm run lint`, and `npm run build` and confirm that all pass.
- [x] 4.4 Run a complete code review with a sub-agent and resolve its findings.
- [x] 4.5 On a real hosting plan, publish a Site, change and delete a Page, and publish again.
