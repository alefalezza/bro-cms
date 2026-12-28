# Tasks

Start after `publish-user-guide` is archived: this change uses the address of the guide and builds on its version of "Dashboard unchanged".

## 1. Typeface

- [x] 1.1 Unless `make-bro-installable` has already done it, add `@fontsource/outfit` with pnpm, import weight 900, and remove Google Fonts from `index.html`. Verify that `pnpm install --frozen-lockfile` succeeds, that a test finds no address of other servers among the resources loaded by `index.html`, and that the logo appears in Outfit when `dist/` is served from `/bro-cms/`.

## 2. Connection dialog

- [x] 2.1 Add `ConnectDialog` and move the contents of `LoginForm` into it, with the shared version of `showModal` and `close` for the tests. Verify with tests that "Connetti GitHub" opens it, that "Chiudi" closes it and discards the text, and that a valid token leads to the list of sites.
- [x] 2.2 Abandon the connection when the dialog closes, and move the wait into `LoginForm`. Verify with a test that a token accepted after the closing is not stored and starts no session, and that a new attempt works.
- [x] 2.3 Open the dialog by itself when GitHub rejects the token. Verify with tests: rejected on return and during use, no error when reopened after closing, dialog closed after a logout. Update the existing tests that expect the login form.
- [x] 2.4 Update chapter 2 of the guide, from the opening of Bro to the token field. Verify that its steps and names match the interface and that `pnpm guide:build` finds no broken link.

## 3. Presentation

- [x] 3.1 Add `HomePage` with the texts of the design and show it in `Shell` without a session. Verify with tests that a first visit shows the page without a token field, that a saved token never shows it, that the address of a Site opens after the connection, and that the links lead to the guide, the license, and Astro in a new tab.
- [x] 3.2 Check each claim against the main specifications and the code, and correct those that are not exact. Verify that every sentence of the design has a requirement, a file, or a page of the GitHub documentation that supports it.
- [x] 3.3 Add the styles and the illustration. Verify in a browser at 320, 768, 1024, and 1440 pixels that the button is visible without scrolling, that nothing scrolls horizontally, and that reduced motion and forced colors keep everything legible.
- [x] 3.4 Add title, description, and Open Graph texts to `index.html`. Verify that they are in `dist/index.html`.
- [x] 3.5 Mention the presentation in `CONTEXT.md` and the README, where they describe the start of Bro. Verify that no text still describes the form as the first screen.

## 4. Footer and address of the presentation

- [x] 4.1 Show `HomePage` at `/about`, also with a session. Verify with tests that a connected User sees "Vai ai tuoi siti" and no button to connect, that the page appears when GitHub does not answer, and that connecting from there opens the list of sites.
- [x] 4.2 Add `Footer` to `Shell`. Verify with tests that it is present without a session, in the list of sites, in a Site, and when the session cannot start, and that its three links have the right name, address, and tab.
- [x] 4.3 Style the footer and adapt the height of the menu of a Site. Verify in a browser at 320, 768, and 1280 pixels: short and long screens, menu collapsed and kept open with its button above the footer, preview beside and over the editor, forced colors, and only the keyboard.
- [x] 4.4 Mention in chapter 3 of the guide where to find the presentation and the code. Verify with `pnpm guide:build`.

## 5. Integration checks

- [x] 5.1 Run the test suite, lint, and both builds, and validate the change with OpenSpec.
- [ ] 5.2 In a browser, with only the keyboard: read the page, open and close the dialog with Escape, and check that the focus returns to the button. Connect with a real token from the button at the end of the page and check that the list of sites starts at the top. Repeat on a telephone.
- [x] 5.3 In the network panel, check that opening and reading the page contacts only the server of Bro.
- [x] 5.4 Run a complete code review with a sub-agent and resolve its findings.
