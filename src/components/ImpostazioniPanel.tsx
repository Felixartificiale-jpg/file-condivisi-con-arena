"use client";

import { useRef, useState } from "react";

type Props = {
  onChanged: () => void;
};

export default function ImpostazioniPanel({ onChanged }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleRestore(file: File) {
    setError(null);
    setMsg(null);
    setBusy(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Ripristino fallito.");
        return;
      }
      setMsg("Backup ripristinato con successo.");
      onChanged();
    } catch {
      setError("File non valido o non leggibile.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-semibold text-slate-900">Impostazioni</h2>
      <p className="mt-1 text-sm text-slate-500">
        Esporta o ripristina l'intero archivio (soci, ripartizioni e password) in
        un singolo file. Utile per i cambi persona e per spostare i dati tra PC o
        tra PC e deploy online.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-medium text-slate-900">Scarica backup</h3>
          <p className="mt-1 text-sm text-slate-500">
            Salva tutti i dati in un file JSON sul tuo computer.
          </p>
          <button
            onClick={() =>
              (window.location.href = "/api/backup")
            }
            className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            ⬇ Scarica backup
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-medium text-slate-900">Carica backup</h3>
          <p className="mt-1 text-sm text-slate-500">
            Sostituisce soci e ripartizioni con quelli del file. Se hai già
            impostato una password su questa installazione, quella non viene
            toccata (il coordinatore continua a usare la sua).
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleRestore(f);
            }}
            className="mt-3 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {msg && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {msg}
        </p>
      )}

      <p className="mt-6 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
        Nota: il database è un singolo file (<code>cer.db</code>) nella cartella
        dell'app. Puoi anche copiarlo direttamente per fare una copia di sicurezza
        offline.
      </p>
    </section>
  );
}
