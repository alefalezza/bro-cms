# Tasks

## 1. Colors and buttons

- [x] 1.1 Define the greens and the colors of the buttons in `index.css` and replace every use of the blue in both stylesheets. Verify that no blue of the main color remains (`0d6efd`, `0256c7`, `13,110,253`, `6ea1ff`, and `ddf4ff` outside `badge-adoptable`), and check links, the sidebar, counters, language tabs, and dragging in a browser.
- [x] 1.2 Restyle the classes of buttons, with states for pointer, focus, disabled, and forced colors. Verify in a browser the login, the list of Pages, a Page with an unavailable action, and Publishing while it is in progress; measure the contrast of the text on every background.
- [x] 1.3 Remove the border of the fields, with states for pointer, focus, wrong value, disabled, and forced colors. Verify them in a browser and measure the contrast.
- [x] 1.4 Make long texts taller and let them follow their content. Verify in a browser the initial height, growing, shrinking, and the formatting buttons with a long text.

## 2. Icons

- [x] 2.1 Add `lucide-react` with pnpm. Verify that `pnpm install --frozen-lockfile` succeeds and that the production build contains only the imported icons.
- [x] 2.2 Add the icons of the design to every button, replace the characters, show `LoaderMark` in place of the icon during a real wait (see the design), and add the missing `title` to icon buttons. Verify with a test that every button of the Page editor, the menu editor, and the list of Pages shows an icon and has a name, and that the existing tests, which find buttons by name, pass unchanged.
- [x] 2.3 Update chapters 4, 5, 6, and 7 of the guide where they name the buttons ↑, ↓, ✕, and the other characters. Verify that every button named in `doc/` matches the interface.

## 3. Blocks

- [x] 3.1 Replace the boxes of `card`, `site-item`, `list-item`, and `add-pages` with lines and spacing. Verify in a browser, at 320, 768, and 1280 pixels, every screen: login, sites (also with unusable repositories), activation, Pages with subpages, Page editor with several sections and translations, menus, redirects, languages, and Publishing. No line is doubled and no screen scrolls horizontally.

## 4. Preview

- [x] 4.1 Add `useMediaQuery` and open the preview by default when there is room, without moving the focus. Verify with tests: open by default in a wide window with the focus outside the preview; closed in a narrow one; still closed after the User closes it and edits; closed when the window becomes narrower, unless the User opened it.
- [x] 4.2 Replace the text of the device buttons with icons. Verify with a test that "Telefono" can be chosen by name, is marked as chosen, and changes the width of the Page.
- [x] 4.3 Update "Anteprima" in chapter 4 of the guide and the README. Verify that they describe both the wide and the narrow window.

## 5. Integration checks

- [x] 5.1 Run the test suite, lint, and the production build, and validate the change with OpenSpec.
- [x] 5.2 Compare the colors of the guide website, if `publish-user-guide` is complete, with the new variables, and merge the requirement "Dashboard unchanged" of the two changes. Verify that the main specification will keep both the link to the guide and the visual style.
- [x] 5.3 In a browser, open a Page of a real Site at 1100, 1200, and 1600 pixels, resize the window across 1200 pixels, and use the editor and the preview with only the keyboard.
- [x] 5.4 Run a complete code review with a sub-agent and resolve its findings.
