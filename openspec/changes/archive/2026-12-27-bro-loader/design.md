# Design

## Decisions

- **Inline SVG and CSS**, without a library or an animated image. A stretch of the outline runs along the symbol and the green dot pulses.
- **Two forms.** `Loader` fills an empty screen and announces its text. `LoaderMark` is decorative and goes before a text that already describes the wait.

```tsx
<Loader>Apertura del sito...</Loader>
<button disabled><LoaderMark />Connessione...</button>
```

- **The large form appears after 0.2 seconds**, so that a short wait does not flash. Opening a Site is made of several waits, each with its own `Loader`: a new one takes over the time already waited, so the animation does not start again.
- **One color on primary buttons**, where the colors of the logo cannot be read.
- **No animation while saving or refreshing the preview.** These happen during typing and would distract; their text is enough.
