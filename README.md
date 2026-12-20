# Preventivi · web app (PWA)

App per iPhone e Mac che sostituisce il foglio "Preventivo più giornate V3". Stessi calcoli al centesimo, dati salvati solo sul dispositivo, funziona offline, PDF per il cliente.

## Provarla subito sul Mac (senza pubblicare nulla)
Apri `index.html` con Safari. Funziona tutto tranne installazione e modalità offline, che richiedono un indirizzo https.

## Installarla (dopo la pubblicazione su un indirizzo https, es. GitHub Pages)
- **iPhone:** apri l'indirizzo in Safari → Condividi → "Aggiungi alla schermata Home".
- **Mac (macOS Sonoma o successivo):** apri l'indirizzo in Safari → menu File → "Aggiungi al Dock".
Dopo la prima apertura l'app funziona anche senza rete.

## Dati
- Restano solo sul dispositivo: nessun server, nessun account.
- iPhone e Mac hanno archivi separati. Per spostare i preventivi: Impostazioni → Esporta backup, poi Importa backup sull'altro dispositivo.
- Fai un backup ogni tanto: se elimini l'app dalla Home, i dati vengono cancellati.

## Calcoli
Il motore è in `calc.js` (puro, senza interfaccia). Test: `node test/calc.test.js .`
Caso reale Elitter: subtotale 1.612,60 €, licenza 215,64 €, totale fattura 2.570,00 €; con ADV stampa licenza 1.293,84 €.

## PDF cliente
Sintetico (una riga per giornata) o dettagliato (tutte le voci). Mai tariffe, maggiorazioni, netto, INPS o tasse.
Gli importi delle righe sono riportati in proporzione al Compenso fatturato, così la somma delle righe coincide con il Compenso.

## File
index.html · styles.css · app.js (interfaccia) · calc.js (calcoli) · defaults.js (listino iniziale) · pdf.js (PDF) · sw.js (offline) · manifest.webmanifest · icons/ · vendor/jspdf (libreria PDF, MIT)
