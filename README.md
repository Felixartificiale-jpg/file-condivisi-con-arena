# CER · Riparto TIP

Applicazione web per gestire l’anagrafica dei soci e ripartire gli importi TIP ricevuti dal GSE.

## Funzionalità

- Anagrafica soci con caselle **Consumatore** e **Produttore**.
- Criteri di riparto: quote uguali, energia condivisa, quote personalizzate e **60 e 40**.
- Nel criterio 60 e 40: 60% del netto ai produttori e 40% ai consumatori, in parti uguali dentro ciascun gruppo.
- I soci con entrambe le caselle selezionate sono prosumer e partecipano a entrambe le quote.
- Accantonamento percentuale per la CER.
- Anteprima in tempo reale, quadratura automatica dei centesimi e storico dei riparti.
- Esportazione CSV compatibile con Excel.

## Requisiti

- Node.js 20.9 o successivo.
- PostgreSQL 14 o successivo.
- npm.

## Installazione

1. Installare le dipendenze:

   ```bash
   npm install
   ```

2. Creare il file `.env` partendo da `.env.example` e impostare `DATABASE_URL` con i dati del proprio database PostgreSQL.

3. Creare le tabelle:

   ```bash
   npx drizzle-kit push
   ```

4. Avviare in sviluppo:

   ```bash
   npm run dev
   ```

   Aprire `http://localhost:3000`.

## Produzione

```bash
npm run build
npm run start
```

## Nota

Lo strumento ripartisce internamente l’importo ricevuto dal GSE; non calcola la TIP spettante. Il criterio utilizzato deve essere coerente con statuto, regolamento e delibere della CER.

L’archivio contiene il codice sorgente, non i dati presenti nell’istanza online. Prima di pubblicare l’applicazione su Internet è consigliabile aggiungere autenticazione e controllo degli accessi.
