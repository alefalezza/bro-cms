## Context

`bro-repository-layout` already reserves paths for page and navigation data, without defining their contents. This change supplies contracts for repository files consumed by future CMS features. See `proposal.md` for motivation and `specs/cms-content-data/spec.md` for observable behavior.

## Goals / Non-Goals

**Goals:**
- Make page and navigation data self-contained, human-readable JSON files in `/bro`.
- Make each page addressable by a stable slug and validate relations between index, page documents, and navigation.
- Leave `metadata` and `content` extensible without constraining editor-specific shape.

**Non-Goals:**
- Define editor UI, content schema, redirects, assets, menu ordering UI, or repository write operations.
- Add migration for existing page data; no prior format exists.

## Decisions

### Keep a denormalized page index and page documents

`/bro/pages.json` carries fields required for listings, while `/bro/pages/<slug>.json` contains page payload. The indexed title and document title must agree, preventing ambiguous list/detail views. Every indexed slug has one document and no unindexed document is allowed. This avoids reading every page document to show a page list.

Alternative considered: derive the index by scanning `/bro/pages`. Rejected because creation and modification metadata would need repeated document reads and no canonical list order exists.

### Use file basename as canonical slug

The index `slug` maps directly to `/bro/pages/<slug>.json`; path-safe slugs prevent a record from escaping the pages directory. Slugs remain stable identifiers even when titles change.

Alternative considered: store an arbitrary filename alongside a separate slug. Rejected because it duplicates identity and enables mismatched links.

### Separate internal and external navigation destinations

A node has exactly one destination: `slug` for an indexed internal page, or absolute HTTP(S) `url` for an external link. Every node carries `children`, enabling nesting beneath either destination kind without variant shapes.

Alternative considered: permit both fields and give `url` precedence. Rejected because rendered destination becomes ambiguous and invalid references can remain hidden.

### Preserve opaque content extensions

`metadata` accepts only object elements and `content` accepts one object, but their properties remain unconstrained. Future content models can add semantics without changing this storage contract.

## Risks / Trade-offs

- Duplicate page title in index and document can drift -> validate equality whenever data is loaded or written.
- Missing data files do not constitute a valid content dataset -> creation and initialization behavior belongs to a future repository-operation change.
- Slug rename changes page filename and navigation references -> a future rename flow must define its repository update and conflict behavior.
- Arbitrary metadata/content shape limits semantic validation -> editor-specific specifications must define any required fields later.
- External URLs are intentionally constrained to HTTP(S) -> unsupported schemes require a future contract revision.

## Migration Plan

1. Introduce parsing and validation against these contracts.
2. Implement repository initialization and writes in a future change.
3. Roll back by removing format validation; no migration or persisted legacy format is involved.

## Data Relationships

```mermaid
classDiagram
  class PagesIndex {
    PageIndexEntry[] pages
  }
  class PageIndexEntry {
    string title
    string slug
    string createdAt
    string updatedAt
    string author
  }
  class PageDocument {
    string title
    object[] metadata
    object content
  }
  class NavigationMenu {
    string name
    PageTreeNode[] pageTree
  }
  class PageTreeNode {
    string label
    string slug
    string url
    PageTreeNode[] children
  }
  PagesIndex "1" --> "0..*" PageIndexEntry
  PageIndexEntry "1" --> "1" PageDocument : /bro/pages/<slug>.json
  NavigationMenu "1" --> "0..*" PageTreeNode
  PageTreeNode "1" --> "0..*" PageTreeNode : children
  PageTreeNode --> PageIndexEntry : internal slug reference
```
