# Personalizzare il sito

Questo capitolo richiede di modificare il codice. Puoi farlo direttamente su GitHub o sul tuo computer.

Per provare il sito in locale serve [Node.js](https://nodejs.org):

```bash
git clone https://github.com/tuo-utente/tuo-sito.git
cd tuo-sito
npm install
npm run dev
```

## I file che contano

| Percorso | Contenuto | Chi lo modifica |
| --- | --- | --- |
| `bro/pages/`, `bro/navigation.json`, `bro/redirects.json` | Contenuti | Bro |
| `bro/config.json` | Nome del sito, lingue e destinazione | Bro; il nome si cambia a mano |
| `bro/sections.json` | Tipi di sezione e layout | Tu |
| `bro/astro/`, `bro/deploy/` | Funzionamento di Bro | Bro: meglio non toccarli |
| `src/components/bro/` | Aspetto delle sezioni | Tu |
| `src/layouts/BroPage.astro` | Cornice delle pagine | Tu |

## Cambiare l'aspetto

Il sito nuovo ha gli stili in `src/layouts/BroPage.astro`, nel blocco `<style is:global>`. Per esempio, per un altro carattere e un altro colore del testo cambia solo `font` e `color` nella regola `body`, lasciando il resto:

```css
font: 1rem/1.6 Georgia, serif;
color: #202a44;
```

Ogni sezione ha il proprio componente, per esempio `src/components/bro/hero.astro`.

## Mostrare un menu

In un layout in `src/layouts/`, aggiungi l'`import` tra le due righe `---` che si trovano all'inizio del file:

```js
import BroMenu from '../../bro/astro/BroMenu.astro'
```

Poi, dentro `<body>`, dove vuoi il menu:

```astro
<nav aria-label="Principale">
  <BroMenu name="main" />
</nav>
```

Per un altro menu cambia `name`, per esempio in `footer`. `BroMenu` genera elenchi `<ul>` annidati. Un menu che non esiste non mostra nulla.

## Un sito in più lingue

Se non hai mai modificato `src/layouts/BroPage.astro`, Bro lo aggiorna da solo quando [attivi le lingue](12-lingue.md). Se l'hai modificato non lo tocca, e queste righe vanno aggiunte a mano in quel file. Prima salva le lingue in Bro, che aggiunge al sito i file da importare.

Tra le due righe `---`:

```js
import BroAlternates from '../../bro/astro/BroAlternates.astro'
import BroLanguages from '../../bro/astro/BroLanguages.astro'
import { getBroHome } from '../../bro/astro/content'
```

Nella pagina:

```astro
<html lang={page.language ?? 'it'}>
  <head>
    <BroAlternates page={page} />
  </head>
  <body>
    <a href={getBroHome(page)}>Nome del sito</a>
    <BroLanguages page={page} />
  </body>
</html>
```

| Elemento | A cosa serve |
| --- | --- |
| `lang` | Dichiara la lingua della pagina. |
| `BroAlternates` | Indica le traduzioni ai motori di ricerca. |
| `getBroHome` | Porta alla pagina iniziale nella lingua della pagina. |
| `BroLanguages` | Mostra i link alle traduzioni. Se non ce ne sono, non mostra nulla. |

### Se le pagine usano un layout del tuo progetto

Quando attivi Bro in un sito esistente puoi scegliere un tuo layout. Allora `BroPage.astro` contiene solo il contenuto, e `<html>` e `<head>` stanno nel tuo layout. Bro aggiunge da solo i link per cambiare lingua; il resto va fatto così.

In `src/layouts/BroPage.astro` passa la pagina al tuo layout:

```astro
<SiteLayout title={page.title} page={page}>
```

Nel tuo layout, dopo gli `import` di `BroAlternates` e `getBroHome`, usa `page` solo quando c'è: le pagine scritte nel codice non ce l'hanno.

```astro
---
const { title, page } = Astro.props
---
<html lang={page?.language ?? 'it'}>
  <head>
    <title>{title}</title>
    {page && <BroAlternates page={page} />}
  </head>
  <body>
    <a href={page ? getBroHome(page) : '/'}>Nome del sito</a>
    <slot />
  </body>
</html>
```

Dopo questa modifica Bro considera `BroPage.astro` personalizzato e non lo aggiorna più.

### I menu

`BroMenu` riconosce la lingua dall'indirizzo: non serve cambiarlo. Per mostrare il menu di una lingua precisa aggiungi `language`, per esempio `<BroMenu name="main" language="en" />`.

Bro non gestisce le pagine scritte nel codice: se ne vuoi una in inglese, creala per esempio in `src/pages/en/`.

## Aggiungere un tipo di sezione

Servono due cose. Esempio: una sezione "Citazione".

**1. Dichiarala** in `bro/sections.json`, dentro l'elenco `sections`. Se la aggiungi in fondo, metti una virgola dopo la sezione precedente: un JSON non valido impedisce a Bro di aprire i contenuti.

```json
{
  "type": "quote",
  "label": "Citazione",
  "fields": [
    { "name": "quote", "label": "Frase", "type": "longtext", "required": true },
    { "name": "author", "label": "Autore", "type": "text" }
  ]
}
```

**2. Crea il componente** `src/components/bro/quote.astro`. Il nome del file è il `type`:

```astro
---
const { quote, author } = Astro.props
---
<blockquote>
  <p>{quote}</p>
  {author && <footer>{author}</footer>}
</blockquote>
```

Salva entrambi i file nello stesso commit, poi riapri il sito in Bro.

### Tipi di campo

| `type` | Campo in Bro |
| --- | --- |
| `text` | Una riga di testo. |
| `longtext` | Più righe di testo semplice, senza formati. |
| `markdown` | Testo ricco, con l'editor visuale. |
| `image` | Scelta e caricamento di un'immagine. |
| `link` | Collegamento. |
| `boolean` | Casella da spuntare. |
| `select` | Scelta tra i valori di `options`. |
| `list` | Elenco ripetibile con i campi di `fields`. Non può contenere un altro elenco. |

`type` della sezione e `name` dei campi iniziano con una lettera minuscola e contengono solo lettere, numeri e trattini. I nomi di campo `id` e `type` sono riservati (tranne dentro un elenco).

### Testo ricco, immagini e link

Nel componente usa le funzioni di Bro. `renderMarkdown` trasforma il Markdown in HTML; `siteUrl` corregge gli indirizzi quando il sito sta in una sottocartella, come succede spesso su GitHub Pages.

```astro
---
import { siteUrl } from '../../../bro/astro/content'
import { renderMarkdown } from '../../../bro/astro/markdown'

const { body, image, imageAlt = '', link } = Astro.props
---
<div set:html={renderMarkdown(body)} />
{image && <img src={siteUrl(image)} alt={imageAlt} />}
{link && <a href={siteUrl(link)}>Scopri di più</a>}
```

### Attivare il testo ricco in un sito già esistente

Bro non modifica `bro/sections.json` e i componenti di un sito già attivato. Se lì **Testata**, **Schede** e **Invito all'azione** hanno ancora un campo di testo semplice, servono due modifiche nello stesso commit:

1. In `bro/sections.json` cambia `longtext` in `markdown` per il campo `text` di quelle sezioni.
2. Nei componenti `hero.astro`, `cards.astro` e `call-to-action.astro` importa `renderMarkdown` e sostituisci il paragrafo del testo. In `cards.astro` il valore è `item.text`:

```astro
{text && <div set:html={renderMarkdown(text)} />}
```

Se fai solo la prima, il sito mostra i simboli del Markdown.

## Layout e aree

In `bro/sections.json`, ogni layout ha una o più **aree**, ognuna con il proprio elenco di sezioni nell'editor:

```json
"layouts": [
  { "name": "standard", "label": "Standard", "areas": [{ "name": "main", "label": "Contenuto" }] },
  {
    "name": "sidebar",
    "label": "Con colonna laterale",
    "areas": [{ "name": "main", "label": "Contenuto" }, { "name": "aside", "label": "Colonna" }]
  }
]
```

Poi, in `src/layouts/BroPage.astro`, decidi dove mettere ogni area sostituendo la riga con `<BroArea page={page} />` (nel sito nuovo è racchiusa in `<main>`):

```astro
<main><BroArea page={page} area="main" /></main>
{page.layout === 'sidebar' && <aside><BroArea page={page} area="aside" /></aside>}
```

Senza `area`, `BroArea` mostra tutte le aree di seguito.

## Contenuti di Bro in una tua pagina

Puoi inserire un'area di una pagina di Bro in una pagina scritta da te, indicando il suo indirizzo (`index` per la pagina iniziale):

```astro
---
import BroArea from '../../bro/astro/BroArea.astro'
---
<BroArea page="promozioni" area="main" />
```

Il percorso di `import` è relativo a una pagina in `src/pages/`. Se la pagina `promozioni` viene eliminata o spostata, la costruzione del sito si ferma.

## Attenzione

La pubblicazione si ferma se un contenuto non è valido. In particolare, non eliminare o rinominare un tipo di sezione, un'area o un layout ancora usato da qualche pagina.

---

Avanti: [Problemi e soluzioni](11-problemi.md)
