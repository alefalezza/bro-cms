# Design

## Context

The page already has five reasons, three steps, and two lists by audience. Every claim must describe behavior that Bro has.

## Decisions

- **Position.** After the steps: people first learn why and how, then look for details. The top of the page stays unchanged, so the main button remains in view.
- **Form.** A `ul` of white tiles, all of the same size, with green icons, in one or three columns, so that fifteen tiles leave no gap. Colored tiles of different widths were tried and rejected: they competed with the carousel and suggested that some features matter more.
- **Carousel.** A list that scrolls sideways, with CSS scroll snapping and two buttons. The next card is partly visible, which shows that there is more, so the scrollbar is hidden. It needs no library, works with touch and with the arrow keys, and keeps every reason in the document for screen readers and searches. The width of the cards follows the window, so that a part of the next one shows at every width. Quick clicks add up: each starts from the destination of the previous one. When the last card is completely in view the buttons start again from the first, so they are never disabled and never lose the focus. It does not move by itself: people read at their own pace.
- **Colors.** Each reason has one color of the logo: green for simple, cyan for free, yellow for secure, purple for private, red for open source. The background mixes it with white and the icon mixes it with the color of the text, so no other color is introduced. The full colors would leave too little contrast under the text, below 4.5:1 for purple and red.
- **Boxes.** `visual-style` forbids them in lists and forms, where they add noise to work. The presentation is read once and needs rhythm, so it is an exception.
- **Conditions beside the claims.** Placeholders in the preview, size of images, redirects only for published Pages, and installation only where the browser supports it.

| Claim | Specification |
| --- | --- |
| Pages, images | `page-editing` |
| Preview | `page-preview` |
| Menus | `menu-editing` |
| Languages | `site-languages` |
| Several sites | `repository-selection` |
| Redirects | `redirect-management` |
| Drafts, conflicts, commits, result | `content-publishing` |
| GitHub Pages, FTP, FTPS | `site-deployment` |
| Installation, offline guide | `installable-application` |
| Privacy | `product-presentation`, `github-authentication` |
| Security of a static site | `site-deployment` |
| Open source | `project-license` |

## Risks

- A feature changes and the text does not. The table names the specification to compare it with.
