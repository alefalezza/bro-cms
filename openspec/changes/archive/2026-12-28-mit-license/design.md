# Design

## Decisions

- `LICENSE` contains the standard MIT text without changes, in the root, so that GitHub and other tools recognize it.
- The copyright holder is the author of the repository, from the year of the first commit.
- `package.json` uses the SPDX identifier `MIT`. The package stays `private`, which only prevents its publication on npm.

## Risks / Trade-offs

- [Bro copies files from `site/` into every activated Site, and they contain no license notice] → Not changed here: it would alter the adapter files that Bro recognizes by their hash.
