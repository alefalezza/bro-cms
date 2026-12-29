# Proposal

## Why

The headline of the presentation, "Il CMS che ti dà una mano, con leggerezza", could describe any software. The value of Bro is in what it removes: server, database, updates, and subscriptions.

## What Changes

- The headline becomes "Il CMS, senza il peso di un CMS". The text below it already names what is missing, so it stays as it is.
- The three steps are shorter, and the lists for those who manage contents and those who develop the site are more specific.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: only the wording changes. The requirements of `product-presentation` still hold.

## Impact

- `src/components/HomePage.tsx`. The tests identify the headline by its first words, which are the same.
