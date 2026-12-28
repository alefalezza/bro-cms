# Proposal

## Why

Whoever opens Bro for the first time finds a form that asks for a GitHub token, and nothing that says what Bro is or why to trust it. The people it is made for, who manage or develop static sites, need to see at a glance that it is simple, free or nearly so, secure, private, and open source.

## What Changes

- Without a session, Bro opens on a page that presents the product, in Italian, with short texts and an appearance derived from the logo.
- The page has five parts: what Bro is, five reasons to choose it, how it works in three steps, what it offers to those who manage contents and to those who develop the site, and a final invitation.
- **Connetti GitHub** becomes a button, at the top and at the end of the page. It opens a dialog with the current instructions and token field.
- The page also has an address of its own, `#/about`, where connected Users can open it.
- Every screen ends with a footer: the symbol of Bro, and links to the presentation, the guide, and the code on GitHub.
- When GitHub rejects the saved token, the dialog opens by itself and explains why, as the form does today.
- Bro includes the Outfit typeface instead of loading it from Google Fonts. Today every visit contacts Google, which would contradict the promise of privacy.
- The page gets a title and a description for search engines and shared links.

## Capabilities

### New Capabilities

- `product-presentation`: the page shown without a session and at its own address, its contents, the accuracy of its claims, and its appearance.

### Modified Capabilities

- `github-authentication`: the connection takes place in a dialog, and logout leads to the presentation.
- `site-navigation`: without a session the logo leads to the presentation, and the typeface comes with Bro. Every screen has a footer, the dashboard included.

## Impact

- `src/App.tsx`, `src/components/LoginForm.tsx`, `src/hooks/useGitHubAuth.ts`, `src/App.css`, `index.html`, and new components for the page and the footer.
- Tests that reach the login form in `src/App.test.tsx`.
- Chapter 2 of the user guide, which describes how to connect.
- New dependency `@fontsource/outfit` (OFL-1.1 license), of which only weight 900 is used.
- Uses the colors, buttons, and icons of `visual-style`, already implemented, and the guide of `publish-user-guide`, which has to be archived first.
- `make-bro-installable` also includes the typeface: the first of the two changes adds it.
- For connected Users only the footer and the new address are added. No change to Sites or to the token and its permissions.

## Non-goals

- Showing the presentation to connected Users unless they ask for it.
- A footer in the website of the guide, which has its own layout and already links to Bro.
- A version in other languages, a dark theme, a blog, or testimonials.
- Screenshots or videos of the interface, which would have to be redone at every change.
- Visit statistics.
