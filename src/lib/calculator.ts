/**
 * Logica di ripartizione del contributo TIP del GSE tra i soci di una CER.
 *
 * Criteri supportati:
 *  - "proporzionale": il TIP è ripartito in proporzione all'energia condivisa
 *    di ciascun socio.
 *  - "sessanta_quaranta": il 60% del totale va ai soci produttori e il 40% ai
 *    soci consumatori, ciascun pool distribuito proporzionalmente all'energia
 *    condivisa dei soci appartenenti a quel gruppo. Un socio "prosumer" (sia
 *    produttore che consumatore) riceve da entrambi i pool.
 *
 * Prima della ripartizione può essere trattenuta una percentuale a favore
 * dell'associazione (per spese di gestione).
 *
 * Funzioni pure, utilizzabili sia lato server che client.
 */

export type Criterio = "proporzionale" | "sessanta_quaranta";

export type Gruppo = "produttori" | "consumatori" | "entrambi" | "tutti" | "nessuno";

export type SocioInput = {
  id: number;
  nome: string;
  energiaCondivisaKwh: number;
  isProduttore: boolean;
  isConsumatore: boolean;
};

export type QuotaRisultato = {
  socioId: number | null;
  nome: string;
  energiaCondivisaKwh: number;
  gruppo: Gruppo;
  quotaPct: number;
  importo: number;
};

export type RisultatoRipartizione = {
  criterio: Criterio;
  importoTrattenuta: number;
  importoDaRipartire: number;
  totaleEnergia: number;
  importoProduttori: number;
  importoConsumatori: number;
  quote: QuotaRisultato[];
};

export function arrotonda2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Distribuisce un importo (in euro) in parti proporzionali ai pesi,
 * arrotondando ogni parte al centesimo in modo che la somma coincida
 * esattamente con l'importo totale (metodo del resto maggiore).
 */
export function distribuisciCentesimi(totaleEuro: number, pesi: number[]): number[] {
  const totaleCent = Math.round(totaleEuro * 100);
  if (totaleCent === 0) return pesi.map(() => 0);

  const sommaPesi = pesi.reduce((a, b) => a + b, 0);
  if (sommaPesi <= 0) return pesi.map(() => 0);

  const grezzi = pesi.map((w) => (totaleCent * w) / sommaPesi);
  const base = grezzi.map((x) => Math.floor(x));
  let residuo = totaleCent - base.reduce((a, b) => a + b, 0);

  const frazioni = grezzi
    .map((x, i) => ({ i, f: x - base[i] }))
    .sort((a, b) => b.f - a.f);

  for (let k = 0; k < residuo; k++) {
    base[frazioni[k % frazioni.length].i] += 1;
  }

  return base.map((c) => c / 100);
}

function ruoloGruppo(isProduttore: boolean, isConsumatore: boolean): Gruppo {
  if (isProduttore && isConsumatore) return "entrambi";
  if (isProduttore) return "produttori";
  if (isConsumatore) return "consumatori";
  return "nessuno";
}

function calcolaProporzionale(
  importoDaRipartire: number,
  soci: SocioInput[],
): RisultatoRipartizione {
  const sociValidi = soci.filter((s) => s.energiaCondivisaKwh > 0);
  const totaleEnergia = sociValidi.reduce(
    (sum, s) => sum + s.energiaCondivisaKwh,
    0,
  );
  const pesi = sociValidi.map((s) => s.energiaCondivisaKwh);
  const importi = distribuisciCentesimi(importoDaRipartire, pesi);

  const quote: QuotaRisultato[] = sociValidi.map((s, idx) => ({
    socioId: s.id,
    nome: s.nome,
    energiaCondivisaKwh: s.energiaCondivisaKwh,
    gruppo: "tutti",
    quotaPct:
      importoDaRipartire > 0
        ? arrotonda2((importi[idx] / importoDaRipartire) * 100)
        : 0,
    importo: importi[idx],
  }));

  return {
    criterio: "proporzionale",
    importoTrattenuta: 0,
    importoDaRipartire,
    totaleEnergia,
    importoProduttori: 0,
    importoConsumatori: 0,
    quote,
  };
}

function calcolaSessantaQuaranta(
  importoDaRipartire: number,
  soci: SocioInput[],
): RisultatoRipartizione {
  const sociValidi = soci.filter(
    (s) => s.energiaCondivisaKwh > 0 && (s.isProduttore || s.isConsumatore),
  );

  const prodMembri = sociValidi.filter((s) => s.isProduttore);
  const consMembri = sociValidi.filter((s) => s.isConsumatore);

  // Pool di riferimento (60% / 40%) arrotondati, ridefiniti per evitare
  // perdite di centesimi rispetto all'importo da ripartire.
  let prodPool = arrotonda2(importoDaRipartire * 0.6);
  let consPool = arrotonda2(importoDaRipartire - prodPool);

  // Se un gruppo è vuoto, l'intero importo confluisce nell'altro.
  if (prodMembri.length === 0 && consMembri.length > 0) {
    consPool = importoDaRipartire;
    prodPool = 0;
  } else if (consMembri.length === 0 && prodMembri.length > 0) {
    prodPool = importoDaRipartire;
    consPool = 0;
  }

  const importiProd = distribuisciCentesimi(
    prodPool,
    prodMembri.map((s) => s.energiaCondivisaKwh),
  );
  const importiCons = distribuisciCentesimi(
    consPool,
    consMembri.map((s) => s.energiaCondivisaKwh),
  );

  const totaleEnergia = sociValidi.reduce(
    (sum, s) => sum + s.energiaCondivisaKwh,
    0,
  );

  const quote: QuotaRisultato[] = sociValidi.map((s) => {
    let importo = 0;
    if (s.isProduttore) {
      const idx = prodMembri.indexOf(s);
      if (idx >= 0) importo += importiProd[idx];
    }
    if (s.isConsumatore) {
      const idx = consMembri.indexOf(s);
      if (idx >= 0) importo += importiCons[idx];
    }
    return {
      socioId: s.id,
      nome: s.nome,
      energiaCondivisaKwh: s.energiaCondivisaKwh,
      gruppo: ruoloGruppo(s.isProduttore, s.isConsumatore),
      quotaPct:
        importoDaRipartire > 0
          ? arrotonda2((importo / importoDaRipartire) * 100)
          : 0,
      importo: arrotonda2(importo),
    };
  });

  return {
    criterio: "sessanta_quaranta",
    importoTrattenuta: 0,
    importoDaRipartire,
    totaleEnergia,
    importoProduttori: prodPool,
    importoConsumatori: consPool,
    quote,
  };
}

export function calcolaRipartizione(params: {
  importoTip: number;
  trattenutaPct: number;
  criterio: Criterio;
  soci: SocioInput[];
}): RisultatoRipartizione {
  const { importoTip, trattenutaPct, criterio, soci } = params;

  const importoTrattenuta = arrotonda2(
    (importoTip * Math.max(0, trattenutaPct)) / 100,
  );
  const importoDaRipartire = arrotonda2(importoTip - importoTrattenuta);

  const base =
    criterio === "sessanta_quaranta"
      ? calcolaSessantaQuaranta(importoDaRipartire, soci)
      : calcolaProporzionale(importoDaRipartire, soci);

  return { ...base, importoTrattenuta };
}

export function elencoSociSenzaRuolo(
  soci: SocioInput[],
): SocioInput[] {
  return soci.filter(
    (s) =>
      s.energiaCondivisaKwh > 0 && !s.isProduttore && !s.isConsumatore,
  );
}
