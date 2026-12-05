# CER · Ripartizione TIP del GSE

Applicazione web (Next.js) per le **Comunità Energetiche Rinnovabili (CER)**
che devono ripartire il contributo **TIP** (Tariffa di Incentivazione per la
Produzione) erogato dal GSE tra i propri soci.

Funziona **offline su PC** (database SQLite locale, nessun server esterno) ed è
anche pronta per un deploy online.

## Funzionalità

- **Anagrafica Soci**: nome/ragione sociale, POD, tipo (fisica/giuridica),
  energia condivisa (kWh), consumo, ruolo **Produttore** / **Consumatore**,
  stato attivo/inattivo.
- **Criteri di riparto**:
  - *Proporzionale all'energia condivisa*.
  - **60 / 40**: il 60% del contributo ai soci **produttori** e il 40% ai soci
    **consumatori**, ciascun pool proporzionale all'energia condivisa.
- **Trattenuta gestione**: percentuale trattenuta dall'associazione.
- **Password di accesso**: la prima volta si imposta una password; i dati sono
  così protetti anche su PC condivisi.
- **Backup / Ripristino**: esporta o importa l'intero archivio (soci,
  ripartizioni **e** password) in un singolo file JSON. Ideale per i cambi
  persona e per spostare i dati tra PC o tra PC e deploy online.
- **Storico**: ripartizioni salvate, dettaglio, badge criterio/ruolo, export CSV.

## Avvio in locale (PC, offline)

```bash
npm install
npm run dev          # apri http://localhost:3000
```

Al primo avvio:
1. Imposta una **password** di accesso (schermata iniziale).
2. Inserisci i **soci** nella scheda "Soci".
3. Crea una **ripartizione TIP** nella scheda "Ripartizione TIP".

Le tabelle del database SQLite (`cer.db`) vengono create automaticamente.
Per un backup completo puoi anche copiare il file `cer.db`.

## Deploy online (Vercel + GitHub)

L'app è un'applicazione Next.js standard. Su Vercel collega il repo GitHub e
imposta la variabile d'ambiente `DATABASE_FILE` (o usa un database gestito).
Ricorda di esportare/importare i dati con la funzione **Backup** nella scheda
"Impostazioni", perché su Vercel il file locale non persiste.

## Note

L'arrotondamento al centesimo usa il metodo del resto maggiore, per cui la somma
delle quote coincide esattamente con l'importo da ripartire. I calcoli sono a
scopo gestionale: verifica sempre con il tuo commercialista.
