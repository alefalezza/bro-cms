# Tasks

## 1. Header

- [x] 1.1 Add the header slot in `App.tsx` and render the Site name, GitHub link, and dashboard link in it from `SitePage.tsx`, removing them from the page content. Verify with `App.test.tsx`: the banner shows the website name and the GitHub address of a configured Site, and the repository name when the repository cannot be read.
- [x] 1.2 Verify with `App.test.tsx` that the dashboard link opens the list and the banner then shows no Site identity, and that the website name appears in the banner after activation.
- [x] 1.3 Style the identity, including long names and narrow windows. Verify in a browser at 320, 768, and 1280 px that logout and the dashboard link remain usable and the page does not scroll horizontally.
- [x] 1.4 Place the name above the repository address and the dashboard link before the application name. Verify the position and size in a browser.
- [x] 1.5 Show logout in every header and the dashboard link as icons. Verify with `App.test.tsx` that they are found by their names "Esci" and "Dashboard", and check it in a browser.

## 2. Sidebar

- [x] 2.1 Replace the tabs in `ContentArea.tsx` with the sidebar and remove the `.tabs` styles. Verify with `ContentArea.test.tsx`: Pages is the current section while a Page is edited, and counters appear only when they are not zero.
- [x] 2.2 Verify with `App.test.tsx` that activation and incompatible repositories show no section navigation.
- [x] 2.3 Add the sticky sidebar and the row above the content below 768 px. Verify both in a browser with a long Page.
- [x] 2.4 Move the side-by-side preview to 1200 px. Verify in a browser that it fits beside the editor at 1200 px and covers the whole window, sidebar included, at 1199 px.

## 3. Integration checks

- [x] 3.1 Compare the dashboard before and after the change in a browser at 320 and 1280 px and confirm that only the header differs, and that its height is the same as in a Site from 768 px.
- [x] 3.2 Run `npm test`, `npm run lint`, and `npm run build` and confirm that all pass.
- [x] 3.3 Run a complete code review with a sub-agent and resolve its findings.
