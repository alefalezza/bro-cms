# Tasks

Start only after `page-redirects` is archived.

## 1. Data and adapter

- [x] 1.1 Accept slugs with several segments in `contract.ts` and read nested files in `content.ts`. Verify with `contract.test.ts`: nested slugs, `index` alone, and refusal of `index` as a segment, empty segments, and `..`.
- [x] 1.2 Record released hashes and detect outdated or changed adapter files. Verify with tests: current, released, and changed file, and a changed file without a recorded hash.
- [x] 1.3 Build a sample project with nested Pages, menus, and redirects on Astro 5, 6, and 7, with and without a prefix and a base path. Verify addresses and precedence of developer pages in the same directory.

## 2. Page logic

- [x] 2.1 Read Pages at every depth from GitHub. Verify with `octokitRepositoryInspector.test.ts`, including more than 50 files.
- [x] 2.2 Add `buildPageTree` and `planPageMove`. Verify with unit tests: segment without a Page, developer page, move below itself, and home page.
- [x] 2.3 Move a Page with its subpages in one transaction, updating menus and redirects. Verify with `contentWorkspace.test.ts`: success, one address in use, failed save that changes nothing, and discard of one moved Page.
- [x] 2.4 Publish the adapter update with the first subpage. Verify with `contentWorkspace.test.ts`: released, changed and confirmed, changed and declined, and a publication without subpages that updates nothing.

## 3. Page screens

- [x] 3.1 Show the Page tree with collapsing, subpage creation, and segments without a Page. Verify with `ContentArea.test.tsx`.
- [x] 3.2 Add the parent field to creation and address change, with the confirmation for subpages. Verify with `ContentArea.test.tsx`.
- [x] 3.3 Support nested addresses in the editor route and in the preview, including its links. Verify with `ContentArea.test.tsx` and `pageRenderer.test.ts`.

## 4. Menu screens

- [x] 4.1 Add `moveItem` and `menuItemsForPages`. Verify with `menuTree.test.ts`: each position, a move inside itself, and an excluded intermediate Page.
- [x] 4.2 Show menus as a tree with collapsing, **Aggiungi voce sotto**, and announcements. Verify with `ContentArea.test.tsx` using only the keyboard.
- [x] 4.3 Add **Aggiungi pagine**. Verify with `ContentArea.test.tsx`.
- [x] 4.4 Add dragging. Verify in a browser with mouse and touch: before, inside, after, Escape, and release outside the menu.

## 5. Documentation and integration checks

- [x] 5.1 Update "Page", "Menu", and "Rules" in `CONTEXT.md` and the repository layout in `README.md`.
- [x] 5.2 Check Pages and Menu in a browser at 320, 768, and 1280 px with four levels and long titles.
- [x] 5.3 Run `npm test`, `npm run lint`, and `npm run build` and confirm that all pass.
- [x] 5.4 Run a complete code review with a sub-agent and resolve its findings.
- [x] 5.5 On a real Site activated before this change, create a subpage, move its parent, publish, and open the old and new addresses.
