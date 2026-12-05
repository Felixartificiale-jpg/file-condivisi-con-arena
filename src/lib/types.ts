export type Socio = {
  id: number;
  nome: string;
  codicePod: string | null;
  tipo: "persona_fisica" | "persona_giuridica";
  energiaCondivisaKwh: number;
  consumoTotaleKwh: number | null;
  isProduttore: boolean;
  isConsumatore: boolean;
  attivo: boolean;
  createdAt: string;
};

export type Quota = {
  id: number;
  socioId: number | null;
  nome: string;
  gruppo:
    | "produttori"
    | "consumatori"
    | "entrambi"
    | "tutti"
    | "nessuno";
  energiaCondivisaKwh: number;
  quotaPct: number;
  importo: number;
};

export type Criterio = "proporzionale" | "sessanta_quaranta";

export type Ripartizione = {
  id: number;
  periodo: string;
  dataInizio: string | null;
  dataFine: string | null;
  importoTip: number;
  trattenutaAssociazionePct: number;
  importoTrattenuta: number;
  importoDaRipartire: number;
  criterio: Criterio;
  importoProduttori: number;
  importoConsumatori: number;
  note: string | null;
  createdAt: string;
  numeroSoci?: number;
};
