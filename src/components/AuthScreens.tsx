"use client";

import { useState } from "react";

type Props = {
  configured: boolean;
  onAuthenticated: () => void;
};

export default function AuthScreens({ configured, onAuthenticated }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      const endpoint = configured ? "/api/auth/login" : "/api/auth/setup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Operazione fallita.");
        return;
      }
      onAuthenticated();
    } catch {
      setError("Errore di rete.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <div className="mb-4 text-center">
          <div className="text-3xl" aria-hidden>
            🔐
          </div>
          <h1 className="mt-2 text-lg font-semibold text-slate-900">
            {configured ? "Accesso" : "Imposta la password"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {configured
              ? "Inserisci la password per accedere."
              : "Crea una password di accesso per proteggere i dati dell'associazione."}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-3"
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
          />
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || password.length === 0}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "Attendere…" : configured ? "Accedi" : "Crea password"}
          </button>
        </form>
        {!configured && (
          <p className="mt-3 text-center text-xs text-slate-400">
            Minimo 4 caratteri. La password è salvata solo in locale (nel database
            dell'app).
          </p>
        )}
      </div>
    </div>
  );
}
