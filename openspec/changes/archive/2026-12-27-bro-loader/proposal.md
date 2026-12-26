# Proposal

## Why

While Bro waits for GitHub it shows only a line of text, and in two cases (start of the session, first preview) nothing at all.

## What Changes

- Show the symbol of the Bro logo, animated in its own colors, while a screen loads.
- Show the same symbol, small, beside the text of actions in progress.
- Show the wait also at the start of the session and before the first preview.
- Respect the system setting that reduces motion.

## Capabilities

### New Capabilities

- `loading-feedback`: how the interface shows that something is in progress.

### Modified Capabilities

None.

## Impact

- New component `Loader.tsx`, styles in `App.css`, and the components that wait.
- No new dependency and no change to requests or data.
