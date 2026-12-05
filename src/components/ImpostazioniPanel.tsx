"use client";

import { useRef, useState } from "react";

type Props = {
  onChanged: () => void;
};

export default function ImpostazioniPanel({ onChanged }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [exportPw, setExportPw] = useState("");
  const [importPw, setImportPw] = useState("");
  const importFileRef = useRef<HTMLInputElement>(null);

  function reset() {
    setError(null);
    setMsg(null);
  }

  async function handleExport() {
    reset();
    if (exportPw.length < 4) {
      setError("Inserisci una password di almeno 4 caratteri per cifrare l'archivio.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/archive/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: exportPw }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Esportazione fallita.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      // Prova a leggere il filename dall'header.
      const cd = res.headers.get("Content-Disposition") || "";
      const match = /filename="?([^"]+)"?/i.exec(cd);
      a.download = match?.[1] || `cer-archivio-${new Date().toISOString().slice(0, 10)}.cer`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportPw("");
      setMsg("Archivio cifrato esportato correttamente.");
    } catch {
      setError("Errore di rete.");
    } finally {
      setBusy(false);
    }
  }

  async function handleImport(file: File) {
    reset();
    if (importPw.length < 4) {
      setError("Inserisci la password dell'archivio per importarlo.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("password", importPw);
      form.append("file", file);
      const res = await fetch("/api/archive/import", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Importazione fallita.");
        return;
      }
      setMsg("Archivio importato con successo.");
      setImportPw("");
      onChanged();
    } catch {
      setError("Errore di lettura file.");
    } finally {
      setBusy(false);
      if (importFileRef.current) importFileRef.current.value = "";
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-semibold text-slate-900">Impostazioni</h2>
      <p className="mt-1 text-sm text-slate-500">
        Esporta o importa soci e ripartizioni. Gli archivi con estensione
        <span className="mx-1 rounded bg-slate-100 px-1 font-mono">.cer</span>
        sono cifrati con password: puoi passarli su WhatsApp senza che nessuno
        possa aprirli senza il programma e la password.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-medium text-slate-900">📤 Esporta archivio cifrato (.cer)</h3>
          <p className="mt-1 text-sm text-slate-500">
            Scegli una password (può essere la stessa di accesso o una specifica
            per il file) e scarica l'archivio.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="password"
              value={exportPw}
              onChange={(e) => setExportPw(e.target.value)}
              placeholder="Password dell'archivio"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
            <button
              onClick={handleExport}
              disabled={busy || exportPw.length < 4}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              Esporta
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-medium text-slate-900">📥 Importa archivio (.cer)</h3>
          <p className="mt-1 text-sm text-slate-500">
            Sostituisce soci e ripartizioni attuali con quelli del file. La
            password di accesso dell'installazione corrente resta la tua.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <input
              type="password"
              value={importPw}
              onChange={(e) => setImportPw(e.target.value)}
              placeholder="Password dell'archivio"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
            <input
              ref={importFileRef}
              type="file"
              accept=".cer,application/x-cer-backup"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
              }}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
            />
          </div>
        </div>
      </div>

      <details className="mt-5 rounded-xl border border-slate-200 p-4">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">
          Backup / Ripristino JSON (leggibile, non cifrato)
        </summary>
        <p className="mt-2 text-sm text-slate-500">
          Il file JSON contiene tutti i dati in chiaro. Utile per migrazioni
          tecniche; per condividere su WhatsApp preferisci il formato{" "}
          <span className="font-mono">.cer</span> cifrato.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <a
              href="/api/backup"
              className="inline-block rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ⬇ Scarica JSON
            </a>
          </div>
          <label className="block">
            <input
              type="file"
              accept="application/json,.json"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                reset();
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
                  setMsg("Backup JSON ripristinato.");
                  onChanged();
                } catch {
                  setError("File non valido.");
                } finally {
                  setBusy(false);
                  e.target.value = "";
                }
              }}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-100"
            />
          </label>
        </div>
      </details>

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
        I dati sono salvati in locale nel file{" "}
        <code className="rounded bg-white px-1">cer.db</code>. Il formato{" "}
        <span className="font-mono">.cer</span> è cifrato con AES-256-GCM derivato
        dalla password.
      </p>
    </section>
  );
}
