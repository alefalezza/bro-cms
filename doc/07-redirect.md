# Redirect

Un redirect porta chi apre un vecchio indirizzo a quello nuovo. Serve perché i link salvati e i risultati dei motori di ricerca continuino a funzionare.

## Redirect automatici

Quando cambi l'indirizzo di una pagina **già pubblicata**, Bro crea il redirect da solo.

## Redirect a mano

Sono utili, per esempio, quando sostituisci un vecchio sito. In **Redirect**:

1. in **Vecchio indirizzo** scrivi la parte che segue l'indirizzo del sito, per esempio `/listino.html`. Se il sito è `utente.github.io/nome-sito/`, **non** ripetere `/nome-sito`;
2. in **Destinazione** scegli una pagina oppure **Altro indirizzo**;
3. premi **Aggiungi redirect**.

Come le pagine, i redirect vanno online solo dopo la pubblicazione. Il cestino di un redirect, **Elimina**, lo elimina senza chiedere conferma.

Il vecchio indirizzo non può contenere spazi o parametri: `/pagina.php?id=3` non si può reindirizzare.

## Problemi segnalati

Un redirect che non può funzionare blocca la pubblicazione:

- vecchio indirizzo non valido (deve iniziare con `/`, senza accenti e senza `index.html` finale);
- due redirect dallo stesso indirizzo;
- destinazione mancante;
- redirect che si richiamano in cerchio;
- vecchio indirizzo occupato da un file del sito.

**Non attivo** significa invece che a quell'indirizzo c'è una pagina: i visitatori vedono la pagina. Non blocca la pubblicazione.

---

Avanti: [Pubblicare](08-pubblicare.md)
