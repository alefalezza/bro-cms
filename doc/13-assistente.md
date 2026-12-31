# L'assistente

L'assistente risponde alle tue domande sul sito e su Bro, e può proporti modifiche ai testi. Usa un modello di intelligenza artificiale scelto da te.

È facoltativo: finché non lo apri e non fai una domanda, Bro funziona come sempre e nessun dato va al fornitore del modello.

## Che cosa può fare

Nel menu di un sito premi **Assistente**. Per esempio puoi chiedergli di:

- riscrivere un testo, o controllare la pagina aperta;
- aggiungere una sezione, o creare una pagina con le sue sezioni;
- dirti che cosa manca al sito;
- spiegarti come si fa una cosa in Bro: legge questa guida.

Prima di ogni modifica vedi che cosa cambia, e scegli **Conferma** o **Rifiuta**. La modifica confermata è una bozza, come quelle che fai tu: la vedi nella pagina e va online solo quando [pubblichi](08-pubblicare.md).

L'assistente non può pubblicare, eliminare, spostare o riordinare, caricare immagini, né cambiare menu, redirect, lingue e impostazioni. Non riceve mai il tuo token di GitHub.

Se cambi idea dopo aver confermato, chiedi all'assistente di rimettere il testo di prima, oppure premi **Scarta** accanto alla pagina in **Pubblicazione**: così però elimini tutte le modifiche non pubblicate di quella pagina.

**Le risposte possono essere sbagliate.** Controlla fatti, nomi, prezzi e indirizzi prima di pubblicare.

## Collegare un fornitore

Serve un account presso Claude, OpenAI, Mistral, Gemini o OpenRouter. In alternativa puoi usare [un programma sul tuo computer](#un-modello-sul-tuo-computer).

1. Apri l'assistente e scegli il fornitore in **Modello di**.
2. Premi **Crea una chiave**: si apre la pagina del fornitore. Crea una chiave solo per Bro.
3. Incolla la chiave e premi **Verifica**.
4. Scegli il modello e [dove tenere la chiave](#dove-tenere-la-chiave), poi premi **Usa questo modello**.

**L'uso può avere un costo**, deciso dal fornitore e pagato a lui: Bro non c'entra e non lo conosce. Nelle impostazioni del tuo account presso il fornitore puoi fissare un limite di spesa: fallo prima di cominciare.

## Dove tenere la chiave

Chi ha la chiave può usare il tuo account a tue spese. Per questo scegli tu dove Bro la tiene:

| Scelta | Che cosa comporta |
| --- | --- |
| **Non salvarla** | È la più sicura. La inserisci di nuovo a ogni ricarica della pagina. |
| **Fino alla chiusura della scheda** | Possono leggerla le pagine dello stesso sito aperte in quella scheda. |
| **Su questo dispositivo, cifrata con un PIN** | Inserisci il PIN a ogni ricarica. Quattro cifre fermano chi usa il tuo browser, ma un programma può provarle tutte: una frase lunga protegge molto di più. |
| **Su questo dispositivo, senza PIN** | Possono leggerla tutte le pagine dello stesso sito e chi usa il tuo browser. |

"Lo stesso sito" è l'indirizzo in cui è pubblicato Bro. Su GitHub Pages, per esempio, è `https://nome.github.io`, con tutti i progetti di quell'account.

Per cancellare la chiave premi **Esci dall'assistente**. Si cancella anche quando esci da Bro, pure nelle altre schede aperte, o quando GitHub rifiuta il token. Presso il fornitore resta valida: se non ti serve più, eliminala anche lì.

## Che cosa viene inviato, e a chi

Tutto va dal tuo browser al fornitore che hai scelto, senza passare da un server di Bro. Prima della prima domanda Bro ti dice chi riceve i dati e ti chiede il consenso.

- **Con ogni domanda** partono la domanda, la conversazione, l'elenco delle pagine del sito (titolo, indirizzo, lingua, stato e numero di problemi), le lingue e la schermata aperta.
- **Quando servono alla risposta** partono i testi delle pagine, i tipi di sezione, i menu, i nomi delle immagini e i capitoli di questa guida. I testi comprendono le bozze non pubblicate. Le immagini non partono.
- **Mai**: il token di GitHub, la chiave di altri fornitori, le credenziali FTP, gli altri tuoi siti.

In **Dati inviati con la prossima domanda** leggi i dati che partono subito. Come il fornitore conserva e usa ciò che riceve è scritto nelle sue condizioni: leggile, se nelle bozze ci sono informazioni riservate.

La conversazione non viene salvata: sparisce quando apri un altro sito o ricarichi la pagina, oppure quando premi **Svuota**.

## Un modello sul tuo computer

Con un programma come [Ollama](https://ollama.com) il modello funziona sul tuo computer: non serve un account e i dati non escono da lì, a meno che tu non scelga un modello che il programma usa online.

1. Installa il programma e scarica un modello che sappia usare le funzioni.
2. Autorizza l'indirizzo di Bro. In Ollama si fa con la variabile di ambiente `OLLAMA_ORIGINS`. Per Bro pubblicato su `https://nome.github.io/bro-cms/` il valore è `https://nome.github.io`, senza ciò che segue. Poi riavvia Ollama.
3. In Bro scegli **Programma su questo computer** e premi **Verifica**.

Il browser può chiederti il permesso di raggiungere il computer, e alcuni browser non lo consentono: in quel caso provane un altro.

I modelli piccoli sbagliano più spesso e leggono meno testo. Per questo Bro invia loro dati ridotti: se il tuo legge molto testo, scegli **Invia i dati completi**.
