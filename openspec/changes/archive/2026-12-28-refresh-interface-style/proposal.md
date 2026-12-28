# Proposal

## Why

The interface of Bro does not look like its logo: it uses a generic blue, and boxes with a white background and a gray border inside every screen. The preview, one of its most useful functions, stays hidden until the User asks for it, even when there is room for it.

## What Changes

- Use the green of the dot at the center of the logo as the main color, in place of blue.
- Fill primary buttons with the same green.
- Show secondary and inactive buttons without a border, on a solid, light color.
- Remove the background, side borders, and rounded corners from the blocks inside the screens (lists, forms, and groups). Only lines above and below separate them, with suitable spacing.
- Show text fields and drop-down menus without a border, on a light background that becomes white, with a green outline, while the User writes.
- Make the fields for long texts taller, and let them grow with their content.
- Show beside the text of every button an icon that represents its function. Buttons that show only a character, such as ↑ or ✕, show an icon instead.
- Replace the **Computer** and **Telefono** buttons of the preview with two icon buttons.
- Open the preview together with the Page editor when the window has room for both. On narrower windows nothing changes: the preview opens on request and covers the editor.

## Capabilities

### New Capabilities

- `visual-style`: colors, buttons, icons, and separation of blocks in all the screens of Bro.

### Modified Capabilities

- `page-preview`: the preview is open by default when there is room, and the devices are chosen with icons.
- `site-navigation`: the list of sites follows the new style, while its content and behavior do not change.

## Impact

- `src/index.css`, `src/App.css`, and every component with a button; `PageEditor.tsx` and `PagePreview.tsx` for the preview.
- New dependency `lucide-react` (ISC license) for the icons.
- Chapters 4, 5, 6, and 7 of the user guide and the README, which name the buttons that change.
- On wide windows, opening a Page also downloads the sources of the Site needed by the preview, which until now happened on request.
- The change `publish-user-guide`, in progress, also modifies the requirement "Dashboard unchanged" and uses the colors of Bro: see the design.
- No change to Sites, their files, or the text of buttons and messages.

## Non-goals

- A dark theme.
- Icons for links and for the sections of the sidebar.
- Colored notices, error messages, thumbnails, and the frame of the preview: they keep their background and border.
- Remembering between visits whether the preview was closed.
