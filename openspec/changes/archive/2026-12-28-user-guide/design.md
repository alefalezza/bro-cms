# Design

## Decisions

- **Plain Markdown, no front matter.** The title of a chapter is its first heading and the order is the number in its file name, so the files read well on GitHub and can be loaded later without conversion.
- **Only portable Markdown.** Headings, lists, tables, code blocks, and relative links between chapters. No HTML, diagrams, or images, so any renderer can show the guide.
- **Interface names as shown.** Buttons and messages are quoted in Italian exactly as Bro shows them.
- **Only released behavior.** Changes not implemented yet, such as site languages, are not described.

## Later publication (proposal, not part of this change)

A second Vite entry, `doc.html`, that imports `doc/*.md` as text with `import.meta.glob`, renders them with `marked` (to be added as a dependency, together with the ids of the headings), and reuses the styles of Bro. It adds no framework and no second build. Addresses after `#` select the chapter, as GitHub Pages requires; links between `.md` files and to headings must be rewritten accordingly.

## Risks

- The guide can fall behind the interface. A change that alters what Users see must update `doc/` too.
