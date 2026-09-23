## 1. Data Contracts

- [x] 1.1 Create typed page-index, page-document, navigation-menu, and recursive page-tree-node contracts with validation for required fields, canonical unique slugs, valid case-insensitive GitHub usernames, RFC 3339 UTC timestamps with milliseconds, complete index/document sets, matching page titles, internal references, and exactly one internal/external destination; verify focused unit tests accept valid data and reject every invalid contract case.
- [x] 1.2 Add parsing and serialization entry points for complete `/bro/pages.json` plus `/bro/pages/<slug>.json` datasets and `/bro/navigation.json`; verify tests prove required JSON representations parse and missing index, navigation, or page files and orphaned page files are rejected.

## 2. Verification

- [x] 2.1 Run `npm test` and verify all content-data and existing application tests pass.
- [x] 2.2 Run `npm run lint` and `npm run build` and verify lint and production TypeScript/Vite build succeed.
