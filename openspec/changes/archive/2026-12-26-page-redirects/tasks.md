# Tasks

## 1. Adapter

- [x] 1.1 Add `redirects-contract.ts` with `parseRedirects` and the problem rules. Verify with `contract.test.ts`: valid data, unknown properties preserved, and each problem of the design table.
- [x] 1.2 Add `redirects.ts` and `[...zBroRedirect].astro`, and install them at activation. Verify with `activationPlan.test.ts` that new and existing Sites receive them, also with a prefix, and that the route is not reported as a developer catch-all.
- [x] 1.3 Build a sample project with Astro 5, 6, and 7, with and without a base path and a prefix. Verify the redirect page and its destination, and the precedence of static developer pages, `[...slug]` routes, and Bro Pages.

## 2. Content logic

- [x] 2.1 Read, draft, and view `bro/redirects.json`, with problems, notices, conflicts, and discard. Verify with `contentWorkspace.test.ts`.
- [x] 2.2 Update redirects when a Page moves, returns, or is deleted, and when an address change is discarded. Verify every row of the event table with `contentWorkspace.test.ts`.
- [x] 2.3 Publish redirects and add missing support files without replacing existing ones. Verify with `contentWorkspace.test.ts`: Site with and without the files, and a publication without redirects that adds nothing.

## 3. Interface

- [x] 3.1 Add the Redirect section and its sidebar entry with counter. Verify with `ContentArea.test.tsx`: create, change, and delete a redirect; refusal of an invalid one; notice for an inactive one; unreadable file.
- [x] 3.2 Update the Page settings text, show the redirect created by a move, and name the redirects removed by a deletion in its confirmation. Verify with `ContentArea.test.tsx`.
- [x] 3.3 Show redirects and added support files in Publishing. Verify with `ContentArea.test.tsx`.
- [x] 3.4 Check the section in a browser at 320, 768, and 1280 px, with long addresses and with the keyboard only.

## 4. Documentation and integration checks

- [x] 4.1 Update "Redirect", "MVP Scope", and "Deferred" in `CONTEXT.md`, and the layout and next steps in `README.md`.
- [x] 4.2 Run `npm test`, `npm run lint`, and `npm run build` and confirm that all pass.
- [x] 4.3 Run a complete code review with a sub-agent and resolve its findings.
- [x] 4.4 On a real Site activated before this change, change the address of a published Page, publish, and open the old address.
