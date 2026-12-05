"use client";

import { useState } from "react";
import type { Socio } from "@/lib/types";
import {
  createSocio,
  updateSocio,
  deleteSocio,
} from "@/lib/api";
import {
  formatoNumero,
  formatoPercentuale,
} from "@/lib/format";
import RuoloBadge from "./RuoloBadge";

type Props = {
  soci: Socio[];
  totaleEnergia: number;
  onChanged: () => void;
};

type FormState = {
  id: number | null;
  nome: string;
  codicePod: string;
  tipo: "persona_fisica" | "persona_giuridica";
  energiaCondivisaKwh: string;
  consumoTotaleKwh: string;
  isProduttore: boolean;
  isConsumatore: boolean;
  attivo: boolean;
};

const emptyForm: FormState = {
  id: null,
  nome: "",
  codicePod: "",
  tipo: "persona_fisica",
  energiaCondivisaKwh: "",
  consumoTotaleKwh: "",
  isProduttore: false,
  isConsumatore: true,
  attivo: true,
};

export default function SociManager({ soci, totaleEnergia, onChanged }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function resetForm() {
    setForm(emptyForm);
    setEditing(false);
    setError(null);
  }

  function startEdit(s: Socio) {
    setForm({
      id: s.id,
      nome: s.nome,
      codicePod: s.codicePod ?? "",
      tipo: s.tipo,
      energiaCondivisaKwh: String(s.energiaCondivisaKwh),
      consumoTotaleKwh: s.consumoTotaleKwh === null ? "" : String(s.consumoTotaleKwh),
      isProduttore: s.isProduttore,
      isConsumatore: s.isConsumatore,
      attivo: s.attivo,
    });
    setEditing(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        codicePod: form.codicePod.trim(),
        tipo: form.tipo,
        energiaCondivisaKwh: Number(form.energiaCondivisaKwh) || 0,
        consumoTotaleKwh:
          form.consumoTotaleKwh.trim() === ""
            ? null
            : Number(form.consumoTotaleKwh),
        isProduttore: form.isProduttore,
        isConsumatore: form.isConsumatore,
        attivo: form.attivo,
      };
      if (form.id === null) {
        await createSocio(payload);
      } else {
        await updateSocio(form.id, payload);
      }
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(s: Socio) {
    if (
      !confirm(
        `Eliminare il socio "${s.nome}"? L'operazione non è possibile se è presente in ripartizioni storiche.`,
      )
    )
      return;
    try {
      await deleteSocio(s.id);
      onChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Errore di eliminazione");
    }
  }

  async function toggleAttivo(s: Socio) {
    try {
      await updateSocio(s.id, { attivo: !s.attivo });
      onChanged();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          {editing ? "Modifica socio" : "Nuovo socio"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Inserisci i dati anagrafici e l'energia condivisa (kWh) che determina
          la quota di ripartizione.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Nome / Ragione sociale *
            </label>
            <input
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Es. Condominio Roma 12"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Codice POD
              </label>
              <input
                value={form.codicePod}
                onChange={(e) => setForm({ ...form, codicePod: e.target.value })}
                placeholder="IT001E..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Tipologia
              </label>
              <select
                value={form.tipo}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tipo: e.target.value as FormState["tipo"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              >
                <option value="persona_fisica">Persona fisica</option>
                <option value="persona_giuridica">Persona giuridica</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Energia condivisa (kWh) *
              </label>
              <input
                required
                type="number"
                step="0.001"
                min="0"
                value={form.energiaCondivisaKwh}
                onChange={(e) =>
                  setForm({ ...form, energiaCondivisaKwh: e.target.value })
                }
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Consumo totale (kWh)
              </label>
              <input
                type="number"
                step="0.001"
                min="0"
                value={form.consumoTotaleKwh}
                onChange={(e) =>
                  setForm({ ...form, consumoTotaleKwh: e.target.value })
                }
                placeholder="opzionale"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-700">
              Ruolo ai fini della ripartizione
            </span>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isProduttore}
                  onChange={(e) =>
                    setForm({ ...form, isProduttore: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                ⚙️ Produttore
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isConsumatore}
                  onChange={(e) =>
                    setForm({ ...form, isConsumatore: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                🏠 Consumatore
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.attivo}
              onChange={(e) => setForm({ ...form, attivo: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Socio attivo (incluso nelle ripartizioni)
          </label>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy ? "Salvataggio…" : editing ? "Aggiorna" : "Aggiungi socio"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Annulla
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Elenco soci ({soci.length})
          </h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            {formatoNumero(totaleEnergia)} kWh condivisi
          </span>
        </div>

        {soci.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            Nessun socio inserito. Aggiungi il primo socio dalla form a
            sinistra.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-2">Socio</th>
                  <th className="py-2 pr-2">POD</th>
                  <th className="py-2 pr-2">Ruolo</th>
                  <th className="py-2 pr-2 text-right">Energia cond.</th>
                  <th className="py-2 pr-2 text-right">Peso</th>
                  <th className="py-2 pr-2 text-center">Stato</th>
                  <th className="py-2 text-right">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {soci.map((s) => {
                  const peso =
                    totaleEnergia > 0 && s.attivo
                      ? (Number(s.energiaCondivisaKwh) / totaleEnergia) * 100
                      : 0;
                  return (
                    <tr
                      key={s.id}
                      className={`border-b border-slate-100 ${
                        s.attivo ? "" : "opacity-50"
                      }`}
                    >
                      <td className="py-2 pr-2">
                        <div className="font-medium text-slate-900">
                          {s.nome}
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.tipo === "persona_giuridica"
                            ? "Persona giuridica"
                            : "Persona fisica"}
                        </div>
                      </td>
                      <td className="py-2 pr-2 font-mono text-xs text-slate-600">
                        {s.codicePod ?? "—"}
                      </td>
                      <td className="py-2 pr-2">
                        <RuoloBadge
                          produttore={s.isProduttore}
                          consumatore={s.isConsumatore}
                        />
                      </td>
                      <td className="py-2 pr-2 text-right text-slate-700">
                        {formatoNumero(s.energiaCondivisaKwh)}
                      </td>
                      <td className="py-2 pr-2 text-right text-slate-700">
                        {s.attivo ? formatoPercentuale(peso) : "—"}
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <button
                          onClick={() => toggleAttivo(s)}
                          title={s.attivo ? "Disattiva" : "Attiva"}
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            s.attivo
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {s.attivo ? "Attivo" : "Inattivo"}
                        </button>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => startEdit(s)}
                          className="mr-2 text-xs font-medium text-emerald-700 hover:underline"
                        >
                          Modifica
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Elimina
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
