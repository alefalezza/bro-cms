## Why

Bro CMS riserva gia' i percorsi per pagine e navigazione, ma non definisce contratti persistiti. Un formato canonico permette a interfaccia e integrazioni di leggere e aggiornare contenuti in modo interoperabile.

## What Changes

- Definire `/bro/pages.json` come indice delle pagine con titolo, slug, date di creazione e modifica, e username GitHub dell'autore.
- Definire un documento JSON per pagina in `/bro/pages/<slug>.json` con titolo, metadata e contenuto strutturato.
- Definire `/bro/navigation.json` come elenco di menu, ciascuno con nome e albero ricorsivo di riferimenti a pagine o URL esterni.
- Stabilire vincoli per slug, dataset di pagine completo, riferimenti interni e nodi esterni, inclusi campi richiesti e mutuamente esclusivi.

## Capabilities

### New Capabilities
- `cms-content-data`: Formato persistito per indice pagine, documenti pagina e menu di navigazione Bro.

### Modified Capabilities

- Nessuna.

## Impact

- File di contenuto nel repository: `/bro/pages.json`, `/bro/pages/<slug>.json` e `/bro/navigation.json`.
- Futuri flussi CMS di creazione, modifica, lettura e validazione di pagine e menu.
- Nessuna nuova dipendenza o API esterna.
