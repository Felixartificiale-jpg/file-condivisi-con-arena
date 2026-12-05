"use client";

import { useEffect, useState, useCallback } from "react";
import type { Socio, Ripartizione } from "@/lib/types";
import {
  fetchSoci,
  fetchRipartizioni,
} from "@/lib/api";
import SociManager from "./SociManager";
import RipartizionePanel from "./RipartizionePanel";
import StoricoPanel from "./StoricoPanel";

type Tab = "soci" | "ripartizione" | "storico";

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("soci");
  const [soci, setSoci] = useState<Socio[]>([]);
  const [ripartizioni, setRipartizioni] = useState<Ripartizione[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([fetchSoci(), fetchRipartizioni()]);
      setSoci(s);
      setRipartizioni(r);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sociAttivi = soci.filter((s) => s.attivo);
  const totaleEnergia = sociAttivi.reduce(
    (sum, s) => sum + (s.energiaCondivisaKwh || 0),
    0,
  );

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "soci", label: "Soci", icon: "👥" },
    { id: "ripartizione", label: "Ripartizione TIP", icon: "⚡" },
    { id: "storico", label: "Storico", icon: "📚" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-emerald-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden>
              🌿
            </span>
            <div>
              <h1 className="text-xl font-semibold leading-tight">
                CER · Ripartizione TIP del GSE
              </h1>
              <p className="text-sm text-emerald-100">
                Comunità Energetica Rinnovabile — gestione soci e incentivi
              </p>
            </div>
          </div>

          <nav className="mt-5 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  tab === t.id
                    ? "bg-white text-emerald-800 shadow"
                    : "bg-emerald-600/60 text-white hover:bg-emerald-600"
                }`}
              >
                <span className="mr-1.5" aria-hidden>
                  {t.icon}
                </span>
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-slate-500">
            Caricamento…
          </div>
        ) : tab === "soci" ? (
          <SociManager
            soci={soci}
            totaleEnergia={totaleEnergia}
            onChanged={load}
          />
        ) : tab === "ripartizione" ? (
          <RipartizionePanel
            soci={sociAttivi}
            onCreated={() => {
              load();
              setTab("storico");
            }}
          />
        ) : (
          <StoricoPanel
            ripartizioni={ripartizioni}
            onChanged={load}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Applicazione dimostrativa per la ripartizione del TIP GSE nelle CER ·
        verifica sempre i calcoli con il tuo commercialista
      </footer>
    </div>
  );
}
