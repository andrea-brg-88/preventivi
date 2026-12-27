# Illuminotecnica · web app (PWA)

I calcoli del trattato *Illuminotecnica Universale v1.9*, fatti inserendo solo quello che si legge sugli strumenti: diaframma, tempo, ISO, stop, EV, distanze in metri e centimetri, focale, zoom e potenza del flash, numero guida, L* del contagocce. La matematica resta nel codice.

45 schede in 11 gruppi, nello stesso ordine dei capitoli. App separata da Preventivi: icona, dati e cache sono suoi.

## Come funziona
- **Una scheda, una relazione.** Si inserisce quello che si sa e si tocca *Cerca* su quello che si vuole trovare.
- **Set attivo.** Diaframma, tempo, ISO, luce, distanze e inquadratura passano da una scheda all'altra. *Usa nel set* scrive il risultato, *Annulla* lo toglie. I set si salvano con un nome.
- **Leggo in / Imposto in.** Stop interi, mezzi, terzi o decimi: una scala per leggere, una per impostare. Quello che avanza resta scritto.
- **Attrezzatura.** Dove un numero dichiarato non basta, la risposta porta il suo margine. Le misure salvate prendono il posto dei valori di partenza e ricordano la distanza a cui sono state fatte: da vicino un telo grande cala meno della regola, e lontano da quella distanza il margine cresce.

## Provarla sul Mac senza pubblicare
Apri `index.html` con Safari. Funziona tutto tranne installazione e uso offline, che richiedono un indirizzo https.

## Installarla (dopo la pubblicazione)
- **iPhone:** apri l'indirizzo in Safari → Condividi → "Aggiungi alla schermata Home".
- **Mac (macOS Sonoma o successivo):** apri l'indirizzo in Safari → File → "Aggiungi al Dock".

## Dati
Restano sul dispositivo, senza server né account. iPhone e Mac hanno archivi separati: per passare i set da uno all'altro, Impostazioni → Salva backup, poi Ripristina da backup.

## File
- `motore.js`: formule, scale nominali e valori esatti. Puro, senza interfaccia.
- `schede.js`: le 45 schede (campi, risposta, testi). Puro, senza interfaccia.
- `app.js`, `styles.css`, `index.html`: interfaccia, set, attrezzatura, backup.
- `sw.js`, `manifest.webmanifest`, `icons/`: installazione e uso offline.

A ogni modifica pubblicata va cambiata la versione in due punti: `VERSIONE` in `app.js` e `CACHE` in `sw.js`.

## Test
```
node illuminotecnica/test/motore.test.js
node illuminotecnica/test/schede.test.js
```
Il primo confronta le formule con le tabelle del trattato. Il secondo prova ogni scheda con gli esempi del trattato e con valori a caso: andata e ritorno, testi, campi inutili, parole vietate.
