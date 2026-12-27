# Pubblicare su un server FTP

Invece di GitHub Pages puoi usare un hosting tradizionale che accetta file via FTP o FTPS. **SFTP non è supportato.** Il sito viene comunque costruito da GitHub, che poi carica i file sul server.

## Cambiare destinazione

In **Pubblicazione**, nel riquadro **Destinazione**, premi **Cambia destinazione** e scegli **Server FTP**.

| Campo | Cosa scrivere | Esempio |
| --- | --- | --- |
| Server | Solo il nome del server. | `ftp.esempio.it` |
| Connessione | **Cifrata (FTPS)** se l'hosting la offre. | |
| Porta | Di solito 21. | `21` |
| Cartella sul server | La cartella pubblica del sito. | `/public_html/` |
| Indirizzo del sito | L'indirizzo completo che apriranno i visitatori. | `https://www.esempio.it/` |
| Nome utente e Password | Quelli FTP, dal pannello dell'hosting. | |

Premi **Salva destinazione** e conferma. La pubblicazione parte subito. Le modifiche non ancora pubblicate non sono comprese.

Se prima usavi GitHub Pages, quella copia resta online finché non la disattivi nelle impostazioni del repository.

## Cosa succede ai file sul server

- I file con lo stesso nome di quelli del sito **vengono sostituiti**. Fai una copia del vecchio sito prima della prima pubblicazione.
- Gli altri file non vengono toccati.
- Bro elimina solo file che aveva caricato lui.
- Bro tiene l'elenco dei file caricati in `.bro-deploy.json` e `.bro-deploy.2.json`. **Non cancellarli**, altrimenti le vecchie pagine restano online.

## Credenziali

Nome utente e password sono salvati solo come *secret* cifrati del repository. Server, cartella e indirizzo sono invece nel file `bro/config.json`: li vede chiunque possa leggere il repository.

Se il token non ha il permesso **Secrets**, Bro spiega come aggiungerlo oppure come creare a mano i secret `BRO_FTP_USERNAME` e `BRO_FTP_PASSWORD`.

## Tornare a GitHub Pages

Scegli **GitHub Pages** come destinazione. I file già caricati sul server restano dove sono. Le credenziali salvate vengono eliminate; se il token non può farlo, Bro indica i secret da cancellare.

---

Avanti: [Personalizzare il sito](10-personalizzare.md)
