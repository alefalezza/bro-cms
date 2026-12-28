# Proposal

## Why

The sidebar of a Site takes 13rem even when the User already knows its sections, and gives the same weight to the contents and to the configuration of the Site.

## What Changes

- Give every section an icon.
- Show only the icons at first. Open the names over the content while the pointer is on the sidebar.
- Add a button at the bottom of the screen that keeps the sidebar open.
- Separate Pages, Menu, and Redirect from Languages and Publishing with a line.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-navigation`: icons, collapsed sidebar, and groups of sections.

## Impact

- New `SiteNav.tsx`, taken out of `ContentArea.tsx`; `App.css`; chapter 3 of the guide.

## Non-goals

- Remembering between visits whether the names were shown.
