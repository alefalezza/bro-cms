# Collegare un sito

Dopo l'accesso vedi **I tuoi siti**, cioè i repository che il token può raggiungere. Ognuno ha uno stato:

| Stato | Significato | Cosa fare |
| --- | --- | --- |
| Pronto | Bro è già attivo. | Aprilo e lavora. |
| Vuoto, da inizializzare | Repository vuoto. | [Crea il sito](#un-sito-nuovo). |
| Sito Astro da attivare | Sito Astro senza Bro. | [Attiva Bro](#un-sito-astro-esistente). |
| Da completare | Manca qualche file di Bro. | Aprilo: Bro propone i file mancanti. |
| Da verificare | Lo stato non è ancora chiaro. | Aprilo: Bro lo controlla. |

I repository che Bro non può usare sono in fondo, in **Repository non utilizzabili**, con il motivo: archiviati o senza permesso di scrittura, `bro/config.json` non valido, oppure contengono file ma non sono progetti Astro.

## Un sito nuovo

1. Apri il repository vuoto.
2. Scrivi il **Nome del sito**.
3. Se vuoi, apri **File da aggiungere al branch** per vedere che cosa verrà creato.
4. Premi **Crea il sito**.

Ottieni un sito Astro completo, con una pagina iniziale, il menu principale e la pubblicazione su GitHub Pages. Ora [attiva GitHub Pages](08-pubblicare.md#la-prima-volta-con-github-pages).

## Un sito Astro esistente

Il sito deve usare **Astro 5 o successivo**, stare nella cartella principale del repository e avere la cartella `src/`.

Bro **aggiunge solo file nuovi**: non modifica il tuo codice, le dipendenze o la configurazione di Astro.

Prima di premere **Attiva Bro** puoi scegliere:

- **Nome del sito**.
- **Aspetto delle pagine di Bro**: uno dei tuoi layout, oppure una pagina semplice. Il tuo layout riceve solo il titolo: se richiede altri dati, va adattato il file `src/layouts/BroPage.astro`.
- **Indirizzo delle pagine di Bro**: richiesto solo se il sito gestisce già tutti gli indirizzi principali (per esempio con Starlight). Con `pagine`, la pagina `chi-siamo` avrà indirizzo `/pagine/chi-siamo/`.
- **Pubblica il sito con GitHub Pages**: se il repository ha già dei workflow, la casella non è spuntata; spuntala solo se nessuno di loro pubblica il sito. Se nessun workflow lo pubblica, il sito non va online.

Se un file che Bro vuole aggiungere esiste già, l'elenco dei problemi lo indica: spostalo o rinominalo su GitHub, poi riapri il sito.

Se scegli di pubblicare con GitHub Pages, [attivalo nelle impostazioni del repository](08-pubblicare.md#la-prima-volta-con-github-pages). Se Bro avvisa che lo script di build è personalizzato, va controllato che usi le variabili `SITE_ORIGIN` e `SITE_BASE`, che contengono dominio e sottocartella del sito.

### I menu nei siti esistenti

Il tuo sito non mostra i menu di Bro da solo. Per usarli, aggiungi il componente `BroMenu` al tuo layout: vedi [Mostrare un menu](10-personalizzare.md#mostrare-un-menu).

## Dentro il sito

A sinistra (in alto, sul telefono) trovi le icone di cinque sezioni. Il menu si apre e mostra i nomi quando ci passi sopra con il puntatore; per lasciarlo aperto premi **Tieni aperto il menu**, in fondo alla schermata. Sul telefono restano visibili solo le icone. Una linea separa i contenuti dalla configurazione del sito.

- **Pagine**
- **Menu**
- **Redirect**
- **Lingue**, solo se vuoi un sito in [più lingue](12-lingue.md)
- **Pubblicazione**

I numeri accanto alle voci indicano problemi da correggere o modifiche da pubblicare. L'icona con nove quadrati in alto torna all'elenco dei siti.

In fondo a ogni schermata trovi **Che cos'è Bro**, con la presentazione, **Guida** e **GitHub**, con il codice di Bro.

---

Avanti: [Pagine](04-pagine.md)
