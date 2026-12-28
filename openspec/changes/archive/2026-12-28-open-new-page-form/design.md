# Design

## Context

`pages/*` opens the editor of the Page with that slug, so a word such as `pages/nuova` could hide a real Page. The language of a list is in the parameter `lingua`.

## Decisions

### Address

| Action | Address, after the one of the Site |
| --- | --- |
| Nuova pagina | `pages/_new` |
| Nuova pagina, with English shown | `pages/_new?lingua=en` |
| Aggiungi sottopagina a Servizi | `pages/_new?sotto=servizi` |
| Crea pagina, for the segment `servizi` | `pages/_new?nome=servizi` |

Bro accepts no underscore in addresses, so no Page that it can publish is called `_new`. A file `bro/pages/_new.json` written by hand would have an invalid address: the list would show it, but its editor could not be opened. Being below `pages`, it also keeps **Pagine** marked in the sidebar.

Alternative: `new-page`, beside `pages`. The sidebar would need a rule of its own.

### Navigation

```mermaid
stateDiagram-v2
  List --> Form: Nuova pagina, Aggiungi sottopagina, Crea pagina
  Form --> List: Annulla, Tutte le pagine
  Form --> Editor: Crea pagina
  Editor --> List: Back of the browser
```

- The editor replaces the form in the history: going back would otherwise show a form already used.
- The form names the language in its heading, because the tabs of the languages are not shown.
- A different proposal in the address starts from an empty form (`key` on the parameters).

```tsx
newPagePath({ language: 'en', languages, parent: 'en/services' }) // pages/_new?lingua=en&sotto=en%2Fservices
```

## Risks / Trade-offs

- [An address written by hand can propose a parent that does not exist] → It is shown in **Sotto**, and the creation applies the usual checks.
