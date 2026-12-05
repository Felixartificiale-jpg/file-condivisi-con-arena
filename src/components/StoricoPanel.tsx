"use client";

import { useEffect, useState } from "react";
import type { Ripartizione, Quota, Criterio } from "@/lib/types";
import { fetchRipartizione, deleteRipartizione } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import {
  formatoEuro,
  formatoNumero,
  formatoPercentuale,
  formatoData,
} from "@/lib/format";
import RuoloBadge from "./RuoloBadge";

type Props = {
  ripartizioni: Ripartizione[];
  onChanged: () => void;
};

function etichettaCriterio(c: Criterio): string {
  return c === "sessanta_quaranta"
    ? "60 / 40 (produttori / consumatori)"
    : "Proporzionale";
}

export default function StoricoPanel({ ripartizioni, onChanged }: Props) {
  const [dettaglio, setDettaglio] = useState<{
    ripartizione: Ripartizione;
    quote: Quota[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  async function openDetail(r: Ripartizione) {
    setLoadingDetail(true);
    setDettaglio(null);
    try {
      const data = await fetchRipartizione(r.id);
      setDettaglio(data);
    } finally {
      setLoadingDetail(false);
    }
  }

  function closeDetail() {
    setDettaglio(null);
  }

  async function handleDelete(r: Ripartizione) {
    if (!confirm(`Eliminare la ripartizione "${r.periodo}"?`)) return;
    try {
      await deleteRipartizione(r.id);
      setDettaglio(null);
      onChanged();
    } catch {
      alert("Errore durante l'eliminazione.");
    }
  }

  function exportDetail() {
    if (!dettaglio) return;
    const r = dettaglio.ripartizione;
    const header = [
      "Periodo",
      "Socio",
      "Energia condivisa (kWh)",
      "Peso (%)",
      "Importo (€)",
    ];
    const rows = dettaglio.quote.map((q) => [
      r.periodo,
      q.nome,
      q.energiaCondivisaKwh,
      q.quotaPct,
      q.importo,
    ]);
    rows.push(["", "TOTALE", "", "100,00", r.importoDaRipartire]);
    downloadCsv(
      `ripartizione_${r.id}_${r.periodo.replace(/\s+/g, "_")}.csv`,
      [header, ...rows],
    );
  }

  function exportAll() {
    const header = [
      "ID",
      "Periodo",
      "Dal",
      "Al",
      "TIP GSE (€)",
      "Trattenuta (€)",
      "Ai soci (€)",
      "N. soci",
    ];
    const rows = ripartizioni.map((r) => [
      r.id,
      r.periodo,
      r.dataInizio ?? "",
      r.dataFine ?? "",
      r.importoTip,
      r.importoTrattenuta,
      r.importoDaRipartire,
      r.numeroSoci ?? 0,
    ]);
    downloadCsv("storico_ripartizioni_cer.csv", [header, ...rows]);
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Storico ripartizioni ({ripartizioni.length})
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Elenco di tutte le ripartizioni TIP registrate.
          </p>
        </div>
        {ripartizioni.length > 0 && (
          <button
            onClick={exportAll}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ⬇ Esporta tutto (CSV)
          </button>
        )}
      </div>

      {ripartizioni.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">
          Nessuna ripartizione registrata. Usa la sezione "Ripartizione TIP" per
          crearne una.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-2">Periodo</th>
                <th className="py-2 pr-2">Criterio</th>
                <th className="py-2 pr-2">Date</th>
                <th className="py-2 pr-2 text-right">TIP GSE</th>
                <th className="py-2 pr-2 text-right">Trattenuta</th>
                <th className="py-2 pr-2 text-right">Ai soci</th>
                <th className="py-2 text-right">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {ripartizioni.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 pr-2 font-medium text-slate-900">
                    {r.periodo}
                  </td>
                  <td className="py-2 pr-2">
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {etichettaCriterio(r.criterio)}
                    </span>
                  </td>
                  <td className="py-2 pr-2 text-xs text-slate-500">
                    {r.dataInizio || r.dataFine
                      ? `${formatoData(r.dataInizio)} – ${formatoData(r.dataFine)}`
                      : "—"}
                  </td>
                  <td className="py-2 pr-2 text-right text-slate-700">
                    {formatoEuro(r.importoTip)}
                  </td>
                  <td className="py-2 pr-2 text-right text-slate-700">
                    {formatoEuro(r.importoTrattenuta)}
                  </td>
                  <td className="py-2 pr-2 text-right font-semibold text-emerald-700">
                    {formatoEuro(r.importoDaRipartire)}
                  </td>
                  <td className="py-2 text-right">
                    <button
                      onClick={() => openDetail(r)}
                      className="mr-2 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Dettaglio
                    </button>
                    <button
                      onClick={() => handleDelete(r)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Elimina
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dettaglio && (
        <DetailModal
          ripartizione={dettaglio.ripartizione}
          quote={dettaglio.quote}
          loading={loadingDetail}
          onClose={closeDetail}
          onExport={exportDetail}
        />
      )}
    </section>
  );
}

function DetailModal({
  ripartizione,
  quote,
  loading,
  onClose,
  onExport,
}: {
  ripartizione: Ripartizione;
  quote: Quota[];
  loading: boolean;
  onClose: () => void;
  onExport: () => void;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {ripartizione.periodo}
            </h3>
            <p className="text-sm text-slate-500">
              {ripartizione.dataInizio || ripartizione.dataFine
                ? `${formatoData(ripartizione.dataInizio)} – ${formatoData(ripartizione.dataFine)}`
                : "Periodo senza date"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-xs text-slate-500">TIP GSE</div>
            <div className="mt-1 font-semibold text-slate-900">
              {formatoEuro(ripartizione.importoTip)}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 p-3">
            <div className="text-xs text-amber-700">Trattenuta gestione</div>
            <div className="mt-1 font-semibold text-amber-800">
              {formatoEuro(ripartizione.importoTrattenuta)}
            </div>
            <div className="text-[11px] text-amber-600">
              {formatoPercentuale(ripartizione.trattenutaAssociazionePct)}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <div className="text-xs text-emerald-700">Ripartito ai soci</div>
            <div className="mt-1 font-semibold text-emerald-800">
              {formatoEuro(ripartizione.importoDaRipartire)}
            </div>
          </div>
        </div>

        {ripartizione.criterio === "sessanta_quaranta" && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-amber-50 p-3">
              <div className="text-xs text-amber-700">Pool produttori (60%)</div>
              <div className="mt-1 font-semibold text-amber-800">
                {formatoEuro(ripartizione.importoProduttori)}
              </div>
            </div>
            <div className="rounded-xl bg-sky-50 p-3">
              <div className="text-xs text-sky-700">Pool consumatori (40%)</div>
              <div className="mt-1 font-semibold text-sky-800">
                {formatoEuro(ripartizione.importoConsumatori)}
              </div>
            </div>
          </div>
        )}

        {ripartizione.note && (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {ripartizione.note}
          </p>
        )}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-2">Socio</th>
                {ripartizione.criterio === "sessanta_quaranta" && (
                  <th className="py-2 pr-2">Ruolo</th>
                )}
                <th className="py-2 pr-2 text-right">Energia cond.</th>
                <th className="py-2 pr-2 text-right">Peso</th>
                <th className="py-2 text-right">Quota (€)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Caricamento…
                  </td>
                </tr>
              ) : (
                quote.map((q) => (
                  <tr key={q.id} className="border-b border-slate-100">
                    <td className="py-2 pr-2 font-medium text-slate-900">
                      {q.nome}
                      {q.socioId === null && (
                        <span className="ml-2 text-xs text-slate-400">
                          (storico)
                        </span>
                      )}
                    </td>
                    {ripartizione.criterio === "sessanta_quaranta" && (
                      <td className="py-2 pr-2">
                        <RuoloBadge
                          produttore={q.gruppo === "produttori" || q.gruppo === "entrambi"}
                          consumatore={
                            q.gruppo === "consumatori" || q.gruppo === "entrambi"
                          }
                        />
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
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 font-semibold">
                <td className="py-2 pr-2 text-slate-900">Totale</td>
                <td className="py-2 pr-2 text-right"></td>
                <td className="py-2 pr-2 text-right">100,00 %</td>
                <td className="py-2 text-right text-emerald-800">
                  {formatoEuro(ripartizione.importoDaRipartire)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onExport}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            ⬇ Esporta CSV
          </button>
        </div>
      </div>
    </div>
  );
}
