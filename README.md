# CER · Ripartizione TIP del GSE

Applicazione web (Next.js + PostgreSQL/Drizzle) per le **Comunità Energetiche
Rinnovabili (CER)** che devono ripartire il contributo **TIP** (Tariffa di
Incentivazione per la Produzione) erogato dal GSE tra i propri soci.

## Funzionalità

- **Anagrafica Soci**: nome/ragione sociale, POD, tipo (fisica/giuridica),
  energia condivisa (kWh), consumo, ruolo **Produttore** / **Consumatore**,
  stato attivo/inattivo.
- **Criteri di riparto**:
  - *Proporzionale all'energia condivisa* (ogni socio in base alla propria
    energia condivisa).
  - **60 / 40**: il 60% del contributo ai soci **produttori** e il 40% ai soci
    **consumatori**, ciascun pool distribuito proporzionalmente all'energia
    condivisa. Un socio "prosumer" (produttore + consumatore) riceve da entrambi
    i pool.
- **Trattenuta gestione**: percentuale trattenuta dall'associazione prima della
  ripartizione ai soci.
- **Storico**: ripartizioni salvate, dettaglio, badge criterio/ruolo ed
  **esportazione CSV**.

## Avvio in locale

```bash
npm install
cp .env.example .env        # poi imposta DATABASE_URL
npx drizzle-kit push        # crea le tabelle soci / ripartizioni / quote_ripartizione
npm run dev                 # http://localhost:3000
```

## Note

L'arrotondamento al centesimo usa il metodo del resto maggiore, per cui la somma
delle quote coincide esattamente con l'importo da ripartire. I calcoli sono a
scopo gestionale: verifica sempre con il tuo commercialista.
