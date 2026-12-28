# Sezioni e immagini

Una pagina è una pila di **sezioni**: blocchi già pronti che compili con i tuoi testi e le tue immagini. Non serve scrivere HTML.

## Lavorare con le sezioni

- Premi **Aggiungi una sezione**, poi scegli il **Tipo di sezione**.
- Clicca sul nome di una sezione per aprirla o chiuderla.
- Le frecce **Sposta su** e **Sposta giù** cambiano l'ordine.
- Il cestino, **Elimina**, elimina la sezione, dopo conferma.

Il nome di un'icona compare quando ci passi sopra con il puntatore.

## I tipi di sezione

Questi sono i tipi installati da Bro. Il tuo sito può averne altri, o diversi.

| Sezione | A cosa serve | Campi obbligatori |
| --- | --- | --- |
| Testata | Titolo grande in cima alla pagina, con sottotitolo e immagine. | Titolo |
| Testo | Testo libero, con titoli, elenchi e link. | Testo |
| Testo con immagine | Testo affiancato a un'immagine. In **Posizione dell'immagine**, `right` è a destra e `left` a sinistra. | Testo, Immagine |
| Schede | Più riquadri affiancati, ognuno con titolo, testo e collegamento. | Almeno una scheda, con il suo titolo |
| Invito all'azione | Un messaggio con un pulsante. | Titolo, Testo del pulsante, Collegamento |

Nelle **Schede**, **Aggiungi a Schede** crea un nuovo riquadro; **Sposta su**, **Sposta giù** ed **Elimina** lo spostano o lo eliminano (senza chiedere conferma).

## Formattare il testo

Il testo ricco è disponibile nel campo **Testo** delle sezioni **Testo** e **Testo con immagine**. Ha i pulsanti **Grassetto**, **Corsivo**, **Titolo**, **Elenco** e **Collegamento**. Seleziona il testo e premi il pulsante. Negli altri campi i simboli di formattazione compaiono così come li scrivi.

Il testo usa il formato **Markdown**:

```markdown
## Un titolo

Un paragrafo con una parola in **grassetto** e una in *corsivo*.

- primo punto
- secondo punto

[Scrivici](/contatti/)
```

Per iniziare un nuovo paragrafo lascia una riga vuota.

## Collegamenti

| Dove porta | Cosa scrivere |
| --- | --- |
| Una pagina del sito | `/contatti/` |
| Un altro sito | `https://www.esempio.it` |
| Un punto della stessa pagina | `#orari` |
| Un indirizzo email | `mailto:info@esempio.it` |
| Un telefono | `tel:+390451234567` |

Nei campi di collegamento Bro suggerisce le pagine del sito mentre scrivi. `#orari` funziona solo se uno sviluppatore ha dato a un elemento della pagina `id="orari"`: i titoli scritti nel testo non lo ricevono da soli. Se il sito ha le pagine di Bro sotto un indirizzo, per esempio `pagine`, scrivi `/pagine/contatti/`.

## Immagini

Per ogni campo immagine puoi scegliere un'immagine già nel sito oppure usare **Carica un'immagine**.

- Formati: JPG, PNG, WebP, AVIF, GIF, SVG.
- Dimensione massima: **5 MB**.
- Le immagini caricate finiscono in `public/images/`. Un nome già usato non viene sovrascritto.
- Un'immagine caricata va online solo se una pagina modificata la usa.

Bro non ridimensiona le immagini: riducile prima di caricarle, così il sito resta veloce. Compila **Descrizione dell'immagine**: la leggono chi non vede l'immagine e i motori di ricerca.

---

Avanti: [Menu](06-menu.md)
