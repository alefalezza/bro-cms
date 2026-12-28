# Proposal

## Why

The presentation gives reasons to choose Bro, but no complete list of what it does. People who compare tools look for that list. The sections also look alike, one grid of icons after another, which makes the page monotonous.

## What Changes

- A new section, "Che cosa sa fare", follows the three steps. It lists fifteen features, each with an icon, a title, and a short text.
- The last feature links to the source code, for those who want to change it or contribute.
- Each section gets a layout of its own: a carousel for the five reasons, a large title beside the three steps, equal white tiles for the features, and a dark band for the two audiences.
- The symbol of Bro appears beside "Pronto, bro?", as a decoration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-presentation`: the contents include the list of features, and the source code is also linked from it. The reasons become a carousel, and the sections differ in layout.
- `visual-style`: the presentation may use colored blocks, which the other screens do not have.

## Impact

- `src/components/HomePage.tsx`, `src/App.css`, `src/index.css`, `src/App.test.tsx`.
- The feature "Installabile come app" describes `installable-application`.

## Non-goals

- SFTP. Bro supports FTP and FTPS, so the page names only these.
- Changes to the texts of the other sections, even where they mention the same features.
- A carousel that moves by itself.
