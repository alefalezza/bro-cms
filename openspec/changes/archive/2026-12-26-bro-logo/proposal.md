# Proposal

## Why

The header shows the application name as plain text and the browser tab shows the icon of Vite, so nothing identifies Bro.

## What Changes

- Show the horizontal Bro logo in every header instead of the text, still as a link to the dashboard named "Bro CMS".
- Use the Bro icon as the favicon.
- Load Outfit Black (weight 900), the typeface of the logo, from Google Fonts, without delaying the CMS.
- Correct the SVG namespace of the logo files, without which browsers do not show them as images.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-navigation`: adds the logo and the favicon, and names the logo where the header is described.

## Impact

- `index.html`, `App.tsx`, `App.css`, and `src/assets`.
- The browser requests a stylesheet and a font from Google when the CMS opens. Sites managed with Bro are not affected.
