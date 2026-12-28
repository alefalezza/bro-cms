# Primo accesso

Ti servono:

- un account [GitHub](https://github.com);
- un repository per il sito: uno **vuoto** se parti da zero, oppure quello di un sito Astro esistente;
- l'indirizzo di Bro, da aprire in un browser aggiornato.

## Crea il repository

Se non lo hai già, [crea un repository](https://github.com/new). Per un sito nuovo lascialo vuoto; va bene anche se contiene solo un README. Quando lo crei, **non aggiungere `.gitignore` né licenza**, altrimenti Bro non lo considera vuoto.

Con un account GitHub gratuito, GitHub Pages funziona di solito solo con repository **pubblici**.

## Crea il token

1. Apri Bro: la prima pagina spiega che cos'è. Premi **Connetti GitHub**.
2. Nella finestra che si apre scegli **Crea il token su GitHub**. Nome e permessi sono già compilati.
3. Se il repository appartiene a un'organizzazione, sceglila in **Resource owner**. L'organizzazione può richiedere l'approvazione di un amministratore.
4. In **Repository access** scegli **Only select repositories** e seleziona i siti da gestire.
5. Premi **Generate token** e copia il codice, che inizia con `github_pat_`. GitHub lo mostra una volta sola.
6. Torna in Bro, dove la finestra è rimasta aperta, incollalo nel campo **Token GitHub** e premi **Connetti**.

Il link di Bro chiede questi permessi:

| Permesso | A cosa serve |
| --- | --- |
| Metadata (lettura) | Vedere il repository. |
| Contents (scrittura) | Leggere e salvare i contenuti. |
| Workflows (scrittura) | Aggiungere il file che pubblica il sito. |
| Actions (scrittura) | Seguire e riavviare la pubblicazione. |
| Secrets (scrittura) | Salvare le credenziali FTP. Serve solo se [pubblichi su FTP](09-server-ftp.md). |

Il token proposto non ha scadenza. Puoi impostarne una prima di generarlo.

## Sicurezza

Il token resta in questo browser finché non esci. Chi può usare il tuo browser può quindi modificare i siti scelti:

- non accedere da un computer condiviso, oppure premi **Esci** (l'icona in alto a destra) quando hai finito;
- se il token finisce in mani altrui, [revocalo su GitHub](https://github.com/settings/personal-access-tokens).

**Attenzione:** **Esci** elimina anche le modifiche non pubblicate. Bro ti avvisa prima.

## Installare Bro

Bro si usa dal browser, ma puoi anche installarlo come un programma: avrà la sua icona e la sua finestra, guida compresa.

- **Computer, con Chrome o Edge:** premi l'icona di installazione nella barra degli indirizzi, oppure cerca **Installa** nel menu del browser.
- **Mac, con Safari:** scegli **File > Aggiungi al Dock**.
- **Android, con Chrome:** apri il menu con i tre puntini e scegli **Aggiungi a schermata Home** o **Installa app**.
- **iPhone e iPad:** in Safari premi **Condividi**, poi **Aggiungi alla schermata Home**.

Su iPhone, iPad e Mac con Safari l'applicazione installata non vede i dati di Safari: devi inserire di nuovo il token, e le modifiche non pubblicate in Safari restano lì.

### Senza connessione

Dopo la prima visita Bro e questa guida si aprono anche senza connessione, compresi i capitoli mai letti e la ricerca. Per aprire e modificare i siti serve invece la connessione, perché stanno su GitHub.

### Nuove versioni

Quando c'è una nuova versione, in alto compare **È pronta una nuova versione di Bro**. Premi **Aggiorna** quando ti è comodo: le modifiche salvate nel browser restano. Se hai altre finestre di Bro aperte, ognuna ti chiede di premere **Ricarica**.

## Aggiungere un sito più tardi

Il token vale solo per i repository scelti. Per un sito nuovo, apri il token nelle [impostazioni di GitHub](https://github.com/settings/personal-access-tokens), aggiungi il repository e premi **Aggiorna** nella schermata **I tuoi siti**.

---

Avanti: [Collegare un sito](03-collegare-un-sito.md)
