# Un sito in più lingue

Le lingue sono facoltative. Se il sito ne ha una sola, puoi ignorare questo capitolo: non cambia nulla.

Bro non traduce i testi. Ti aiuta a creare le traduzioni, a collegarle tra loro e a vedere quali mancano.

## Come sono gli indirizzi

Le pagine nella lingua predefinita tengono il loro indirizzo. Quelle nelle altre lingue iniziano con il codice della lingua:

| Pagina | Italiano (predefinita) | Inglese |
| --- | --- | --- |
| Pagina iniziale | `/` | `/en/` |
| Chi siamo | `/chi-siamo/` | `/en/about-us/` |

## Attivare le lingue

1. Apri **Lingue** e premi **Attiva le lingue**.
2. In **Lingua predefinita** scegli la lingua delle pagine che hai già.
3. In **Altre lingue** scegli la seconda lingua. Con **Aggiungi lingua** ne aggiungi altre; se una non è in elenco, scegli **Un’altra: indica il codice**.
4. Controlla gli indirizzi di esempio e i file che Bro aggiornerà.
5. Premi **Salva lingue**.

Le lingue sono salvate **subito** nel sito, senza passare da **Pubblica**. Le altre modifiche in attesa non vengono pubblicate.

In un sito creato da Bro non serve altro. Se l'aspetto delle pagine è stato personalizzato, o se il sito esisteva prima di Bro, la schermata indica che cosa deve [aggiungere chi sviluppa il sito](10-personalizzare.md#un-sito-in-più-lingue).

## Tradurre una pagina

Comincia dalla pagina iniziale, così ogni lingua ha la propria.

1. Apri la pagina da tradurre.
2. Nel riquadro **Traduzioni**, accanto alla lingua, premi **Crea traduzione**.
3. Scrivi il **Titolo** nella nuova lingua e controlla l'**Indirizzo**. Per la pagina iniziale l'indirizzo è fisso.
4. Premi **Crea pagina**.
5. Traduci i testi: la nuova pagina è una copia di quella di partenza.

Prima di pubblicare:

- **Traduci tutto.** **Pubblica** mette online anche le traduzioni non finite, con il testo ancora nella lingua di partenza.
- **Controlla i link nei testi.** Portano ancora alle pagine nella lingua di partenza.

Se poi modifichi una pagina, le sue traduzioni non cambiano e Bro non ti avvisa: aggiornale tu.

### Collegare pagine che esistono già

Se la traduzione è già una pagina del sito, premi **Collega pagina esistente**, scegli la **Pagina da collegare** e premi **Collega**.

**Scollega** toglie solo il collegamento: la pagina resta. Una pagina può avere una sola traduzione per ogni lingua.

### Vedere cosa manca

In **Pagine** scegli la lingua sopra l'elenco. Sotto ogni pagina, **Da tradurre in** elenca le lingue mancanti. Una pagina senza traduzione resta comunque online nella sua lingua.

## Tradurre i menu

Finché una lingua non ha un proprio menu, i visitatori vedono quello della lingua predefinita.

1. Traduci prima le pagine.
2. Apri **Menu** e scegli la lingua.
3. Premi **Crea dal menu in italiano** (il nome è quello della tua lingua predefinita), oppure **Crea vuoto**.
4. Controlla le voci: quelle che aprono una pagina tradotta portano alla traduzione, le altre restano come nel menu di partenza.
5. Pubblica.

I due menu sono poi indipendenti: una voce aggiunta a uno non compare nell'altro.

## Cosa vedono i visitatori

In un sito creato da Bro, nelle pagine che hanno una traduzione compaiono i link per cambiare lingua. Il nome del sito porta alla pagina iniziale della stessa lingua, se l'hai creata, e il menu è quello della lingua. Le traduzioni sono indicate anche ai motori di ricerca.

In un sito che esisteva già, menu, nome del sito e motori di ricerca dipendono dal layout del progetto: vedi [Personalizzare il sito](10-personalizzare.md#un-sito-in-più-lingue).

Bro non sceglie la lingua al posto del visitatore: chi apre `/` vede la lingua predefinita.

## Togliere una lingua o disattivarle tutte

**Togliere una lingua.** Elimina le sue pagine e pubblica. Poi, in **Lingue**, premi **Modifica le lingue**, **Togli** accanto alla lingua e **Salva lingue**.

**Disattivarle tutte.** Premi **Disattiva le lingue**. Non viene eliminato nulla e nessun indirizzo cambia: le pagine tradotte restano online come pagine normali, ma spariscono i link tra le traduzioni e i menu nelle altre lingue. Se riattivi le stesse lingue, tutto torna come prima.

I menu di una lingua tolta o disattivata restano in **Menu**, sotto **Lingua non attiva**. Se non ti servono più, premi **Elimina menu**.

---

Torna all'[indice della guida](README.md)
