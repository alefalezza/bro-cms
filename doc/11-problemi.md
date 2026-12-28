# Problemi e soluzioni

## Accesso

| Problema | Soluzione |
| --- | --- |
| "Il token non è valido, è scaduto oppure è stato revocato." | [Crea un nuovo token](02-primo-accesso.md#crea-il-token). Le modifiche non pubblicate restano nel browser. |
| "Il token non ha i permessi necessari per questo repository." | Controlla i permessi del token. |
| "Il repository non esiste oppure il token non può accedervi." | Aggiungi il repository al token. |
| Il sito non compare nell'elenco. | Aggiungilo al token, poi premi **Aggiorna**. Controlla anche **Repository non utilizzabili**. |

## Modifiche e pubblicazione

| Problema | Soluzione |
| --- | --- |
| Non ritrovo le modifiche fatte su un altro computer. | Le bozze restano nel browser in cui le hai fatte: pubblicale da lì. |
| "Il browser non riesce a salvare le bozze." | Libera spazio e controlla le impostazioni sulla privacy. La navigazione privata può impedirlo. |
| "Il branch predefinito è protetto e non accetta modifiche dirette." | Bro non usa le pull request: la protezione va modificata su GitHub. |
| "GitHub ha ricevuto troppe richieste." | Attendi qualche minuto. |
| "Un file di Bro contiene dati non validi..." | Il messaggio indica il file: correggilo su GitHub. La storia del file mostra l'ultima versione buona. |

## Lingue

| Problema | Soluzione |
| --- | --- |
| "Non puoi togliere questa lingua dalle altre..." | La lingua ha ancora pagine: eliminale e pubblica. Per nascondere solo i collegamenti tra le traduzioni puoi [disattivare le lingue](12-lingue.md#togliere-una-lingua-o-disattivarle-tutte). |
| "Due menu della stessa lingua avrebbero lo stesso nome..." | Elimina uno dei due in **Menu**, pubblica e salva di nuovo le lingue. |
| "Alcune pagine sono traduzioni della stessa pagina nella stessa lingua." | Premi **Scollega** accanto a quelle di troppo. |
| "Questo indirizzo appartiene a un’altra lingua del sito." | La prima parte dell'indirizzo è il codice di una lingua, come `en`: scegline un altro. |

## Sito online

| Problema | Soluzione |
| --- | --- |
| La pubblicazione non riesce. | Apri **Dettagli su GitHub**. Con GitHub Pages controlla di aver [attivato la sorgente](08-pubblicare.md#la-prima-volta-con-github-pages). |
| "I contenuti pubblicati sono su GitHub, ma non risulta alcuna pubblicazione automatica del sito per questa versione." | Il repository non ha un workflow per questa versione. Puoi aggiungere quello di Bro da **Cambia destinazione**, se nessun altro pubblica il sito. |
| Vedo ancora la versione vecchia. | Ricarica la pagina senza cache (Ctrl+F5, o Cmd+Shift+R su Mac). |
| Vedo una pagina diversa da quella modificata. | Il codice del sito ha una pagina allo stesso indirizzo, che ha la precedenza. |
| Il menu non compare. | Il layout deve [mostrare il menu](10-personalizzare.md#mostrare-un-menu) e il nome deve coincidere. |
| I visitatori non vedono i link per cambiare lingua. | Compaiono solo nelle pagine che hanno una traduzione pubblicata. Se il layout è stato modificato, vanno [aggiunti a mano](10-personalizzare.md#un-sito-in-più-lingue). |
| In un'altra lingua compare il menu italiano. | Quella lingua non ha ancora il proprio: [crealo](12-lingue.md#tradurre-i-menu) e pubblica. |
| Il sito appare senza stili o con link rotti. | Se hai un comando di build personalizzato, deve usare le variabili `SITE_ORIGIN` e `SITE_BASE`. |

## Anteprima

| Problema | Soluzione |
| --- | --- |
| Manca una parte della pagina. | Alcuni componenti si vedono solo nel sito pubblicato: Bro li elenca sopra l'anteprima. |
| "L'anteprima non riesce a mostrare questa pagina." | Le modifiche sono comunque salvate. Controlla il componente indicato nel messaggio, poi **Riprova**. |

## Applicazione e nuove versioni

| Problema | Soluzione |
| --- | --- |
| Bro non si aggiorna. | Chiudi tutte le finestre di Bro e della guida, poi riaprilo. Se non basta, ricarica la pagina quando la connessione è stabile. |
| "Bro è stato aggiornato: ricarica questa finestra." | Di solito hai premuto **Aggiorna** in un'altra finestra. Premi **Ricarica** appena puoi: fino ad allora l'anteprima potrebbe non aprirsi. |
| Senza connessione Bro non si apre. | Aprilo una volta con la connessione e aspetta qualche secondo, perché scarichi i suoi file. La navigazione privata può impedirlo. |
| L'applicazione installata con Safari, su iPhone, iPad o Mac, chiede di nuovo il token. | È normale: non vede i dati di Safari. [Inserisci il token](02-primo-accesso.md#crea-il-token). |

---

Avanti: [Un sito in più lingue](12-lingue.md)
