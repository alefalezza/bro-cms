# Come funziona Bro

## Il percorso di una modifica

1. **Modifichi** un contenuto in Bro. La modifica è salvata solo nel tuo browser.
2. **Pubblichi**. Bro invia tutte le modifiche al repository su GitHub, in un solo commit.
3. **GitHub costruisce il sito** e lo mette online, su GitHub Pages o sul tuo hosting.

Finché non premi **Pubblica**, i visitatori non vedono nulla di nuovo.

Bro non ha un proprio server: parla direttamente con GitHub dal tuo browser. Se accendi [l'assistente](13-assistente.md), che è facoltativo, il browser parla anche con il fornitore che scegli tu.

## Le parole da conoscere

| Parola | Significato |
| --- | --- |
| Repository | La cartella del sito su GitHub, con la storia di tutte le modifiche. |
| Commit | Un gruppo di modifiche salvate nella storia del repository. |
| Branch predefinito | La versione principale del repository, di solito `main`. Bro pubblica lì. |
| Token | Una password speciale, con permessi limitati, che permette a Bro di lavorare sui tuoi repository. |
| Workflow | Le istruzioni che GitHub esegue per costruire e pubblicare il sito (GitHub Actions). |
| Astro | Lo strumento che trasforma i contenuti in pagine web. |

## Chi fa cosa

- **Chi gestisce i contenuti** usa Bro: testi, immagini, menu, indirizzi.
- **Chi sviluppa il sito** lavora sul codice: aspetto, componenti e tipi di sezione.

Se il sito è tuo, puoi fare entrambe le cose. L'aspetto si cambia nel codice, non da Bro: vedi [Personalizzare il sito](10-personalizzare.md).

## Cosa non fa Bro

- Non ha utenti propri: chi può modificare il repository su GitHub può modificare il sito.
- Non ha bozze condivise: le modifiche non pubblicate restano nel browser in cui le hai fatte. Solo se usi [l'assistente](13-assistente.md), i testi che legge vanno al suo fornitore.
- Gestisce solo le proprie pagine: quelle scritte nel codice del sito restano agli sviluppatori.
- Non traduce i testi: può gestire [più lingue](12-lingue.md), ma le traduzioni le scrivi tu.
- Non permette di cancellare le immagini già pubblicate.

---

Avanti: [Primo accesso](02-primo-accesso.md)
