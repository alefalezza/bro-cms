# Tasks

## 1. Content contract and adapter

- [x] 1.1 Add `site/bro/astro/languages.ts` with `parseLanguages`, `languageOf`, `homeSlug`, `languageName`, and the check of translation groups. Verify with `contract.test.ts`: every row of the design's file table, each invalid setting, and a group with two Pages of one language.
- [x] 1.2 Accept `translationGroup` in Pages and `language` in menus, with names unique within a language. Verify with `contract.test.ts` that earlier files are still valid, and that a duplicate name and language is refused, also when the default language is written in one of the menus.
- [x] 1.3 Extend `content.ts` with the language and home of a page, `getBroTranslations`, `getBroHome`, and menus by language with fallback; make `BroMenu.astro` find the language from the address. Verify with `pageRenderer.test.ts`: English menu, fallback, and a Site without languages that renders as before.
- [x] 1.4 Add `BroLanguages.astro` and `BroAlternates.astro`, and use them in the three layouts of `site/`. Verify with `pageRenderer.test.ts`: page language, links, `x-default`, and nothing rendered without translations.
- [x] 1.5 Build a sample project with Astro 5, 6, and 7, with and without a base path, a Pages prefix, and `build.format: 'file'`, using the route installed today. Verify addresses, menus, `lang`, and `hreflang`, also for a developer page at `/en/listino/`, and record the result with the `i18n` option of Astro in `design.md`.

## 2. Files of active Sites

- [x] 2.1 Record the new versions in `adapterVersions.ts` and update the adapter by the function in use. Verify with `adapterVersions.test.ts` and `contentWorkspace.test.ts`: a Site whose subpages already work is not updated; one with languages and an old adapter is; a changed `BroMenu.astro` does not matter to subpages; a changed file is accepted once the function is published.
- [x] 2.2 Recognize the layouts released by Bro, including the wrapping one with any path. Verify with a test for each released layout and for a changed one.
- [x] 2.3 Include files added by an update in the preview and in the state after a commit. Verify with `contentWorkspace.test.ts` that an old Site with a first subpage has a complete preview before and after publishing.

## 3. Content logic

- [x] 3.1 Add `change-languages`, which rereads GitHub and commits configuration, adapter, and unchanged layout. Verify with `contentWorkspace.test.ts`: every row of the design's table of changes, every refusal of its flowchart, unknown properties preserved, drafts not published, and conflicts that exist only on GitHub or only with drafts.
- [x] 3.2 Show languages, translations, conflicts, and problems in the content view, also with invalid settings. Verify with `contentWorkspace.test.ts`.
- [x] 3.3 Add `create-translation`, `link-translation`, and `unlink-translation`, and keep groups correct after deletions and discards. Verify every row of the design's group table with `contentWorkspace.test.ts`, also with drafts saved in another tab.
- [x] 3.4 Refuse a new or moved Page whose address belongs to another language. Verify with `contentWorkspace.test.ts`, including the home of a language.
- [x] 3.5 Build the Page tree of one language, and add `translateMenu`. Match menus by name and language in `restoreMenuItems`. Verify with `pageTree.test.ts` and `menuTree.test.ts`, including a discarded deletion of a Page that is in `main` of two languages.
- [x] 3.6 Check groups and languages before publishing, and leave out of the preview only what is invalid. Verify with `contentWorkspace.test.ts` and `pageRenderer.test.ts`.

## 4. Interface

- [x] 4.1 Add the Languages section and its sidebar entry. Verify with `ContentArea.test.tsx`: turn on, add, refused removal, unlinking a Page from a refusal, turn off, invalid settings, adapter confirmation, and changed layout.
- [x] 4.2 Show Pages by language, with missing translations, and create Pages in the chosen language. Verify with `ContentArea.test.tsx`, including a Site without languages that shows no trace of them.
- [x] 4.3 Add the Translations card and limit address fields to the language. Verify with `ContentArea.test.tsx`: create, open, link, and unlink a translation; the home of a language.
- [x] 4.4 Show menus by language, create one from the default language, and show those not in use. Verify with `ContentArea.test.tsx`, also with languages off.
- [x] 4.5 Show the language of changes in Publishing. Verify with `ContentArea.test.tsx`.
- [x] 4.6 Check the new screens in a browser at 320, 768, and 1280 px, with six languages, and with the keyboard only.

## 5. Documentation and integration checks

- [x] 5.1 Update "Language And Translation Group", "Menu", "MVP Scope", "Rules", and "Deferred" in `CONTEXT.md`, and the layout, the editing section, and the instruction about adapter hashes of `README.md`.
- [x] 5.2 Add a chapter about languages to the user guide in `doc/`, with its entry in the index, and update the chapters on Pages, menus, publishing, customization, and problems, and the statement in chapter 1 that Bro does not manage several languages. Verify that every label it names exists in the interface and that its links work.
- [x] 5.3 Run the test, lint, and build scripts of the project and confirm that all pass.
- [x] 5.4 Run a complete code review with a sub-agent and resolve its findings.
- [x] 5.5 On a real Site activated before this change, turn languages on, translate the home, a Page, and the menu, publish, and check the published pages; then turn languages off and check that every address still works.
