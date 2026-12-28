# Design

## Decisions

| Section | Icon | Group |
| --- | --- | --- |
| Pagine | `Files` | Contents |
| Menu | `ListTree` | Contents |
| Redirect | `Signpost` | Contents |
| Lingue | `Languages` | Configuration |
| Pubblicazione | `CloudUpload`, as in its button | Configuration |

```mermaid
stateDiagram-v2
  [*] --> Icons: a Site opens
  Icons --> Over: pointer or keyboard focus on the sidebar
  Over --> Icons: pointer and focus leave
  Over --> Pinned: Tieni aperto il menu
  Pinned --> Icons: Riduci il menu
  note right of Over: covers the content, which does not move
  note right of Pinned: the content makes room
```

- Opening is only CSS (`:hover`, and `:has(:focus-visible)` for the keyboard). A negative margin keeps the column as narrow as the icons, so the content does not move. Only a thin line on the right separates the open sidebar from the content. A delay of 0.1 seconds avoids opening when the pointer only crosses the sidebar.
- On touch screens as wide as a tablet, nothing opens on a tap, because the sidebar would stay open over the new section. The button still shows the names. The condition is `not (pointer: coarse)` and not `hover: hover`, which can be false with a mouse, for example in a browser that detects no pointing device.
- The links cut the names that do not fit, so assistive technologies always read them.
- The sidebar is as tall as the content, and at least as the window: the sections stick to the top and the button to the bottom. In a window lower than 30rem the button does not stick, because it would cover the sections.
- Counters are on the corner of the icon, or at the right end of the row when the sidebar is open.
- `SiteNav` keeps the choice, so it holds while the User moves between sections and is lost on leaving the Site.
- Below 768 pixels the icons are in one row above the content, with a vertical separator. There is no button and nothing opens, not even after pinning in a wider window: a `title` holds the names.
- With forced colors, an outline marks the current section, because browsers replace its background.

```css
.site-nav.is-collapsed { --width: var(--closed); width: var(--width); margin-right: calc(var(--closed) - var(--width)); }
.site-nav.is-collapsed:has(:focus-visible) { --width: var(--open); }
@media (not (pointer: coarse)) { .site-nav.is-collapsed:hover { --width: var(--open); } }
```
