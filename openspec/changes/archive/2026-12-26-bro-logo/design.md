# Design

## Decisions

- **The logo is inline SVG, read from `src/assets/logo-h.svg`.** Its lettering is text in Outfit, and an SVG shown with `<img>` cannot use the typefaces of the page. The file stays the only source of the drawing. It is part of the application, so inserting its markup is safe.

```tsx
<Link to="/" className="logo" aria-label="Bro CMS" dangerouslySetInnerHTML={{ __html: logo }} />
```

- **Google Fonts link in `index.html`**, as requested. Only weight 900 is requested.
- **The stylesheet does not block the page.** A normal stylesheet keeps the page blank while Google Fonts does not answer. It is loaded for print and applied to the screen when it arrives.
- **The favicon contains no text**, so it needs no typeface.

`logo-v.svg` is kept for later use.

## Risks

- Opening the CMS reveals the user's IP address to Google. If this matters in production, the lettering can be converted to shapes, which removes the need for the typeface.
