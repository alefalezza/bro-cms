# Proposal

## Why

On a site page, the Site's identity and the tabs for Pages, Menu, and Publishing sit at the top of the content column. They push the editors down and scroll out of sight on long Pages, so changing section requires scrolling back up.

## What Changes

- Move the Site name, the address of its GitHub repository, and the link to the dashboard from the page content to the application header.
- Make the repository address a link to GitHub. Today it is plain text.
- Replace the tabs of a configured Site with a sidebar containing Pages, Menu, and Publishing, with the same labels, addresses, and counters.
- Place the sidebar above the content on narrow screens, where there is no room beside it.
- Show logout, in every header, and the link to the dashboard as icons.
- Keep the rest of the dashboard (the list of sites) as it is.

## Capabilities

### New Capabilities

- `site-navigation`: identity of the open Site in the header and navigation between its sections.

### Modified Capabilities

- `repository-selection`: the "Configured Site page" requirement is removed, because `site-navigation` replaces it.

## Impact

- Interface only: `App.tsx`, `SitePage.tsx`, `ContentArea.tsx`, and `App.css`.
- The side-by-side Page preview needs a wider window, because the sidebar takes part of the width.
- No change to routes, Worker, GitHub requests, drafts, dependencies, or files installed in Sites.

## Non-goals

Redesigning the dashboard, the login page, or the editors; a collapsible sidebar; new sections; switching directly from one Site to another.
