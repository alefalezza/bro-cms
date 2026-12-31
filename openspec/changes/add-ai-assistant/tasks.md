# Tasks

## 1. Preparation

- [x] 1.1 Add `bro-ai-assistant` from the folder beside this one (`file:../bro-ai-assistant`), with `zod`, to develop on a local branch. Verify with a build that type-checks an import of the library.
- [x] 1.2 Clear the session storage whenever Bro has no token: at a rejection, and at the start of a tab without a session. Verify with a test for each: a `bro_` name in the session storage is deleted, and the drafts remain.

## 2. Access to the open Site

- [x] 2.1 Let `save` tell whether the draft was saved, and keep the latest `view`, `unsaved`, locks, and open screen in a ref. Verify that the existing tests of `ContentArea` pass unchanged.
- [x] 2.2 Add the `AssistantSite` port. Verify with tests through `ContentArea` that it reads an edit not saved yet, that a second change sees the first without waiting for a new drawing, that it knows of a publication started after the assistant was opened, that a failed save is reported and shows the retry, and that a newer version on GitHub becomes a conflict.

## 3. What the assistant knows and can do

- [x] 3.1 Add the reading functions, the data in the two sizes, and the guide as documents. Verify with tests: long Page read by section, unreadable Page, more Pages than the maximum, every chapter of `doc/` available.
- [x] 3.2 Add `textChecks.ts`. Verify with tests: new `<script>`, changed body of an existing one, `<br>` accepted, `javascript:` link written directly, as a reference, and with entities, image outside the Site, and an address already present.
- [x] 3.3 Add the four changing functions. Verify with tests: only the given fields change and unknown properties remain; field changed meanwhile; other section changed meanwhile; other field of the same section changed meanwhile; unknown field, also in an item; invalid link in place of another invalid link; missing required field; lists shown with their labels; list with unknown properties; Bro busy; Page at an address in use or invalid.
- [ ] 3.4 Write the instructions, complete and compact. Verify in 6.3 with real models.

## 4. Panel

- [x] 4.1 Add `SiteAssistant`, the button, and the loading on demand, with a boundary for errors. Verify with tests: nothing loaded before the opening, focus in and out, button that tells whether it is open, conversation kept after closing and after a change of screen, empty in another Site, code that cannot be loaded. Verify in the build that no library file is loaded at the start.
- [x] 4.2 Delete everything at the end of the session. Verify with tests for logout and for a rejected token, with the assistant open, closed, and never opened, and with the key only in memory.
- [x] 4.3 Test a complete question with a simulated provider: consent, reading, confirmation, draft in the editor and in the list of changes. Check in every request that the GitHub token and user name are absent.
- [x] 4.4 Share the room between panel and preview. Verify with tests for the three widths: which of the two is open, and where the focus goes when one closes the other.
- [ ] 4.5 Replace the texts with "Esci" and give the panel the appearance of Bro. Verify in a browser at 320, 768, 1280, and 1920 pixels, without horizontal scrolling, with the preview open and closed, with forced colors, and that the contrast respects `visual-style`.

## 5. Texts and documentation

- [x] 5.1 Correct the claims on privacy and add the assistant to the features in `HomePage.tsx`. Verify with the tests of the presentation, and by reading every sentence that names GitHub, the token, drafts, or servers.
- [x] 5.2 Write `doc/13-assistente.md`, add it to the index, and correct "parla direttamente con GitHub" in chapter 1 and the drafts in the others. Verify with `pnpm guide:build`.
- [x] 5.3 Update `CONTEXT.md`: architecture, the assistant among the terms, and the exception to the rule on credential storage, which the library uses directly. Update `README.md`.

## 6. Checks

- [x] 6.1 Run tests, lint, both builds, and `pnpm pwa:build`, and validate the change with OpenSpec.
- [ ] 6.2 Use the assistant with only the keyboard and with a screen reader, including the confirmation.
- [ ] 6.3 With keys entered by the owner, on a test Site: at least two providers and one local model. Rewrite a text, add a section, create a Page, ask a question on Bro, and read a Page with a hostile order. Compare the published Page with the confirmed text.
- [x] 6.4 Run a complete code review with a sub-agent and resolve its findings.
- [ ] 6.5 Before merging, check that `bro-ai-assistant` is on npm and that its open tasks on real keys and on Ollama are done, then replace the folder with that exact version: the workflow that publishes Bro does not have the folder. Verify with `pnpm install --frozen-lockfile` in a clone.
