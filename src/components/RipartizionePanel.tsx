"use client";

import { useMemo, useState } from "react";
import type { Socio } from "@/lib/types";
import { createRipartizione } from "@/lib/api";
import {
  calcolaRipartizione,
  elencoSociSenzaRuolo,
  type SocioInput,
  type Criterio,
  type Gruppo,
} from "@/lib/calculator";
import {
  formatoEuro,
  formatoNumero,
  formatoPercentuale,
} from "@/lib/format";
import RuoloBadge from "./RuoloBadge";

type Props = {
  soci: Socio[];
  onCreated: () => void;
};

const CRITERI: { id: Criterio; label: string; desc: string }[] = [
  {
    id: "proporzionale",
    label: "Proporzionale all'energia condivisa",
    desc: "Ogni socio riceve in base alla propria energia condivisa.",
  },
  {
    id: "sessanta_quaranta",
    label: "60 / 40 (60% produttori, 40% consumatori)",
    desc: "Il 60% ai soci produttori e il 40% ai soci consumatori, ciascuno proporzionalmente all'energia condivisa.",
  },
];

function etichettaGruppo(g: Gruppo): string {
  switch (g) {
    case "produttori":
      return "Produttori";
    case "consumatori":
      return "Consumatori";
    case "entrambi":
      return "Produttori + Consumatori";
    default:
      return "—";
  }
}

export default function RipartizionePanel({ soci, onCreated }: Props) {
  const [periodo, setPeriodo] = useState("");
  const [dataInizio, setDataInizio] = useState("");
  const [dataFine, setDataFine] = useState("");
  const [importoTip, setImportoTip] = useState("");
  const [trattenutaPct, setTrattenutaPct] = useState("0");
  const [criterio, setCriterio] = useState<Criterio>("proporzionale");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sociInput: SocioInput[] = useMemo(
    () =>
      soci.map((s) => ({
        id: s.id,
        nome: s.nome,
        energiaCondivisaKwh: Number(s.energiaCondivisaKwh),
        isProduttore: s.isProduttore,
        isConsumatore: s.isConsumatore,
      })),
    [soci],
  );

  const risultato = useMemo(() => {
    const imp = Number(importoTip);
    const tratt = Number(trattenutaPct);
    if (Number.isNaN(imp) || imp <= 0 || sociInput.length === 0) return null;
    return calcolaRipartizione({
      importoTip: imp,
      trattenutaPct: Number.isNaN(tratt) ? 0 : tratt,
      criterio,
      soci: sociInput,
    });
  }, [importoTip, trattenutaPct, criterio, sociInput]);

  const sociSenzaRuolo = useMemo(
    () => (criterio === "sessanta_quaranta" ? elencoSociSenzaRuolo(sociInput) : []),
    [criterio, sociInput],
  );

  function sommaQuote() {
    if (!risultato) return 0;
    return risultato.quote.reduce((s, q) => s + q.importo, 0);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const imp = Number(importoTip);
    const tratt = Number(trattenutaPct);
    if (!periodo.trim()) {
      setError("Inserisci il periodo di riferimento.");
      return;
    }
    if (Number.isNaN(imp) || imp <= 0) {
      setError("Inserisci un importo TIP del GSE valido.");
      return;
    }
    if (sociInput.filter((s) => s.energiaCondivisaKwh > 0).length === 0) {
      setError(
        "Non ci sono soci attivi con energia condivisa. Aggiungili nella sezione Soci.",
      );
      return;
    }
    if (
      criterio === "sessanta_quaranta" &&
      elencoSociSenzaRuolo(sociInput).length > 0
    ) {
      setError(
        "Nel criterio 60/40 ogni socio con energia condivisa deve essere contrassegnato come produttore o consumatore.",
      );
      return;
    }
    setBusy(true);
    try {
      await createRipartizione({
        periodo: periodo.trim(),
        importoTip: imp,
        trattenutaAssociazionePct: Number.isNaN(tratt) ? 0 : tratt,
        criterio,
        dataInizio: dataInizio || undefined,
        dataFine: dataFine || undefined,
        note: note.trim() || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore di salvataggio");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          Nuova ripartizione TIP
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Inserisci l'importo erogato dal GSE, scegli il criterio di riparto e
          aggiungi eventuali costi di gestione trattenuti.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Periodo di riferimento *
            </label>
            <input
              required
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              placeholder="Es. 2025 - II trimestre"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Dal
              </label>
              <input
                type="date"
                value={dataInizio}
                onChange={(e) => setDataInizio(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Al
              </label>
              <input
                type="date"
                value={dataFine}
                onChange={(e) => setDataFine(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Importo TIP GSE (€) *
            </label>
            <input
              required
              type="number"
              step="0.01"
              min="0"
              value={importoTip}
              onChange={(e) => setImportoTip(e.target.value)}
              placeholder="0,00"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">
              Criterio di riparto *
            </span>
            <div className="mt-2 space-y-2">
              {CRITERI.map((c) => (
                <label
                  key={c.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${
                    criterio === c.id
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="criterio"
                    checked={criterio === c.id}
                    onChange={() => setCriterio(c.id)}
                    className="mt-0.5 h-4 w-4 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    <span className="block font-medium text-slate-900">
                      {c.label}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {c.desc}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {criterio === "sessanta_quaranta" && sociSenzaRuolo.length > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Attenzione: {sociSenzaRuolo.length} socio/i con energia condivisa
              non hanno ruolo (produttore/consumatore). Contrassegnali
              nell'anagrafica per usare questo criterio.
            </p>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Trattenuta gestione associazione (%)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={trattenutaPct}
              onChange={(e) => setTrattenutaPct(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
            <p className="mt-1 text-xs text-slate-400">
              Percentuale trattenuta per spese di gestione prima della
              ripartizione ai soci.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Note
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Eventuali note (opzionale)"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "Salvataggio…" : "Calcola e salva ripartizione"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          Anteprima ripartizione
        </h2>
        {sociInput.filter((s) => s.energiaCondivisaKwh > 0).length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            Inserisci un importo e assicurati di avere soci attivi con energia
            condivisa valorizzata.
          </p>
        ) : !risultato ? (
          <p className="mt-6 text-sm text-slate-500">
            Inserisci l'importo TIP per visualizzare il prospetto.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-xs text-slate-500">TIP GSE</div>
                <div className="mt-1 text-lg font-semibold text-slate-900">
                  {formatoEuro(Number(importoTip))}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <div className="text-xs text-amber-700">Trattenuta</div>
                <div className="mt-1 text-lg font-semibold text-amber-800">
                  {formatoEuro(risultato.importoTrattenuta)}
                </div>
                <div className="text-[11px] text-amber-600">
                  {formatoPercentuale(Number(trattenutaPct) || 0)}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <div className="text-xs text-emerald-700">Ai soci</div>
                <div className="mt-1 text-lg font-semibold text-emerald-800">
                  {formatoEuro(risultato.importoDaRipartire)}
                </div>
              </div>
            </div>

            {risultato.criterio === "sessanta_quaranta" && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-amber-50 p-3">
                  <div className="text-xs text-amber-700">
                    Pool produttori (60%)
                  </div>
                  <div className="mt-1 text-lg font-semibold text-amber-800">
                    {formatoEuro(risultato.importoProduttori)}
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50 p-3">
                  <div className="text-xs text-sky-700">
                    Pool consumatori (40%)
                  </div>
                  <div className="mt-1 text-lg font-semibold text-sky-800">
                    {formatoEuro(risultato.importoConsumatori)}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-2">Socio</th>
                    {risultato.criterio === "sessanta_quaranta" && (
                      <th className="py-2 pr-2">Ruolo</th>
                    )}
                    <th className="py-2 pr-2 text-right">Energia cond.</th>
                    <th className="py-2 pr-2 text-right">Peso</th>
                    <th className="py-2 text-right">Quota (€)</th>
                  </tr>
                </thead>
                <tbody>
                  {risultato.quote.map((q) => (
                    <tr key={q.socioId} className="border-b border-slate-100">
                      <td className="py-2 pr-2 font-medium text-slate-900">
                        {q.nome}
                      </td>
                      {risultato.criterio === "sessanta_quaranta" && (
                        <td className="py-2 pr-2">
                          <span className="text-xs font-medium text-slate-600">
                            {etichettaGruppo(q.gruppo)}
                          </span>
                        </td>
                      )}
                      <td className="py-2 pr-2 text-right text-slate-700">
                        {formatoNumero(q.energiaCondivisaKwh)}
                      </td>
                      <td className="py-2 pr-2 text-right text-slate-700">
                        {formatoPercentuale(q.quotaPct)}
                      </td>
                      <td className="py-2 text-right font-semibold text-emerald-700">
                        {formatoEuro(q.importo)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 font-semibold">
                    <td
                      className="py-2 pr-2 text-slate-900"
                      colSpan={risultato.criterio === "sessanta_quaranta" ? 2 : 1}
                    >
                      Totale
                    </td>
                    <td className="py-2 pr-2 text-right text-slate-700">
                      {formatoNumero(risultato.totaleEnergia)}
                    </td>
                    <td className="py-2 pr-2 text-right">100,00 %</td>
                    <td className="py-2 text-right text-emerald-800">
                      {formatoEuro(sommaQuote())}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              La somma delle quote coincide con l'importo ripartibile grazie
              all'arrotondamento al centesimo (metodo del resto maggiore).
            </p>
          </>
        )}
      </section>
    </div>
  );
}
