# Pagine

La sezione **Pagine** mostra le pagine di Bro come un albero, secondo i loro indirizzi. Usa le frecce per aprire o chiudere un ramo.

Le etichette accanto a una pagina dicono se è **Nuova** o **Modificata** (non ancora pubblicata), se ha dei problemi, se è **Non leggibile** o **Sostituita dal codice del sito**.

Se il sito ha [più lingue](12-lingue.md), sopra l'elenco scegli la lingua da mostrare. **Da tradurre in** indica le traduzioni che mancano a una pagina.

## Creare una pagina

1. Premi **Nuova pagina**: si apre una schermata con il solo modulo. **Annulla** riporta all'elenco.
2. Scrivi il **Titolo**.
3. In **Sotto** scegli il primo livello o una pagina superiore.
4. Controlla l'**Indirizzo**. Bro lo ricava dal titolo: "Perché noi" diventa `perche-noi`.
5. Premi **Crea pagina**.

Per una sottopagina puoi anche premere **Aggiungi sottopagina**, l'icona accanto alla pagina superiore.

L'indirizzo ammette lettere minuscole senza accenti, numeri e trattini.

### La pagina iniziale

La pagina iniziale è quella che si apre all'indirizzo del sito. Se non esiste ancora, nel modulo di creazione compare la casella **È la pagina iniziale**. Non può avere sottopagine.

## Modificare una pagina

Apri la pagina dall'elenco. Puoi cambiare:

- il **Titolo della pagina**, usato anche nella scheda del browser;
- il **Layout**, se il sito ne prevede più di uno;
- le [sezioni](05-sezioni-e-immagini.md), cioè il contenuto;
- le [traduzioni](12-lingue.md#tradurre-una-pagina), se il sito ha più lingue.

Non c'è un pulsante "Salva": ogni modifica è salvata subito nel browser. Accanto al titolo leggi **Le modifiche sono salvate in questo browser**. Per metterle online devi [pubblicare](08-pubblicare.md).

Un campo mancante o sbagliato è segnalato accanto al campo. La bozza viene salvata lo stesso, ma non puoi pubblicare finché non lo correggi.

## Anteprima

L'anteprima mostra la pagina con le modifiche non ancora pubblicate, con componenti, stili e menu del sito.

- In una finestra larga è già aperta accanto alla pagina. Se non ti serve, premi **Chiudi anteprima** (la **X**): resta chiusa finché non torni all'elenco delle pagine.
- In una finestra stretta, o sul telefono, premi **Mostra anteprima**: copre la pagina finché non la chiudi.
- Le icone **Computer** e **Telefono** cambiano la larghezza.
- I link ad altre pagine di Bro si possono seguire; **Torna alla pagina** riporta indietro.
- Alcune parti, che richiedono la costruzione completa del sito, si vedono solo online: Bro le elenca in **Alcune parti si vedranno solo nel sito pubblicato**.

L'anteprima non pubblica nulla.

## Cambiare indirizzo

Apri **Indirizzo ed eliminazione** in fondo alla pagina, scegli **Sotto** e **Indirizzo**, poi premi **Cambia indirizzo**.

- I menu si aggiornano da soli.
- Le sottopagine si spostano insieme alla pagina, dopo la tua conferma.
- Se la pagina era già pubblicata, Bro crea un [redirect](07-redirect.md) dal vecchio indirizzo.

I link scritti a mano nei testi e nei campi **non** si aggiornano. Il redirect li fa comunque funzionare.

## Eliminare una pagina

In **Indirizzo ed eliminazione** premi **Elimina pagina** e conferma. Bro elimina anche le voci di menu che aprono la pagina e i redirect che portano a essa. Le sottopagine restano ai loro indirizzi, e così le traduzioni.

L'eliminazione arriva online solo dopo la pubblicazione, e Bro **non** crea un redirect: il vecchio indirizzo smette di funzionare. Se serve, [aggiungine uno a mano](07-redirect.md#redirect-a-mano).

Prima di pubblicare puoi recuperare la pagina con **Scarta**, nella schermata **Pubblicazione**. Tornano anche le sue voci di menu e i redirect già pubblicati, senza perdere le altre modifiche a menu e redirect. Voci e redirect che non avevi ancora pubblicato vanno invece ricreati.

## Pagine del sito e pagine di Bro

Se il codice del sito ha già una pagina allo stesso indirizzo, i visitatori vedono quella del codice, non quella di Bro.

---

Avanti: [Sezioni e immagini](05-sezioni-e-immagini.md)
