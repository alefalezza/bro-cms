# Pubblicare

La sezione **Pubblicazione** elenca le modifiche non ancora online.

1. Controlla l'elenco.
2. Premi **Pubblica** (il pulsante indica quante sono le modifiche).
3. Attendi che lo **Stato del sito** dica **Il sito è aggiornato**.

Bro pubblica **tutte le modifiche insieme**. Non puoi sceglierne solo alcune: quelle che non vuoi vanno eliminate con **Scarta**.

La costruzione del sito richiede di solito qualche minuto.

## La prima volta con GitHub Pages

GitHub Pages va attivato una volta per ogni repository:

1. apri il repository su GitHub;
2. vai in **Settings > Pages**;
3. in **Source** scegli **GitHub Actions**.

Se la prima pubblicazione è fallita perché Pages non era attivo, torna in Bro: in **Pubblicazione**, nel riquadro **Stato del sito**, premi **Riprova la pubblicazione**.

Quando la pubblicazione riesce, **Apri il sito** porta al sito online.

Per usare un tuo dominio, configuralo in **Settings > Pages > Custom domain** seguendo la [guida di GitHub](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site), poi pubblica di nuovo il sito perché i link si adattino al nuovo indirizzo.

## Se il pulsante è disattivato

- Ci sono contenuti con problemi: correggili.
- Un menu o un redirect non è valido: usa il link per correggerlo.
- Due pagine nella stessa lingua sono traduzioni della stessa pagina: premi **Scollega** su quella di troppo.
- Le impostazioni delle lingue non sono valide: in **Lingue** premi **Imposta di nuovo le lingue**, sceglile e salva.
- Una modifica non è ancora salvata nel browser: premi **Riprova** sul messaggio di errore.
- C'è un conflitto: vedi sotto.

## Cosa si pubblica da solo

La destinazione del sito e le [lingue](12-lingue.md) non sono nell'elenco: si salvano subito nel sito, senza le altre modifiche, e fanno partire una pubblicazione.

## Conflitti

Se un file che hai modificato è cambiato anche su GitHub (per esempio da un altro computer), Bro mostra **Cambiato su GitHub** e ti fa scegliere:

- **Tieni la mia versione**: la tua sostituirà quella su GitHub;
- **Usa la versione di GitHub**: la tua modifica viene scartata.

Bro non unisce le due versioni. **Aggiorna da GitHub** rilegge lo stato del repository.

## Aggiornamenti dei file di Bro

A volte Bro avvisa che aggiungerà o aggiornerà file nel sito, per esempio per i redirect, le sottopagine o le lingue. Se uno sviluppatore ha modificato quei file, Bro chiede conferma prima di sostituirli.

## Se la pubblicazione fallisce

Apri **Dettagli su GitHub** per leggere il motivo. Corretto il problema, premi **Riprova la pubblicazione**. Con GitHub Pages il sito online resta quello di prima; con FTP può essere aggiornato solo in parte.

## Tornare indietro

Bro non ha un pulsante per annullare una pubblicazione. Puoi correggere il contenuto e pubblicare di nuovo, oppure annullare il commit con Git (`git revert`).

## Se lavori anche sul codice

Bro salva nel branch predefinito. Prima di inviare le tue modifiche al codice scarica quelle di Bro:

```bash
git pull --rebase
```

---

Avanti: [Pubblicare su un server FTP](09-server-ftp.md)
