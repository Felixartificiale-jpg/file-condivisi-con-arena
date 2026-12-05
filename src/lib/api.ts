import type { Socio, Ripartizione, Quota } from "./types";

async function handle(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Si è verificato un errore.");
  }
  return data;
}

export async function fetchSoci(): Promise<Socio[]> {
  const res = await fetch("/api/soci", { cache: "no-store" });
  const data = await handle(res);
  return data.soci as Socio[];
}

export async function createSocio(payload: Partial<Socio>): Promise<Socio> {
  const res = await fetch("/api/soci", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handle(res);
  return data.socio as Socio;
}

export async function updateSocio(
  id: number,
  payload: Partial<Socio>,
): Promise<Socio> {
  const res = await fetch(`/api/soci/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handle(res);
  return data.socio as Socio;
}

export async function deleteSocio(id: number): Promise<void> {
  const res = await fetch(`/api/soci/${id}`, { method: "DELETE" });
  await handle(res);
}

export async function fetchRipartizioni(): Promise<Ripartizione[]> {
  const res = await fetch("/api/ripartizioni", { cache: "no-store" });
  const data = await handle(res);
  return data.ripartizioni as Ripartizione[];
}

export async function createRipartizione(payload: {
  periodo: string;
  importoTip: number;
  trattenutaAssociazionePct: number;
  criterio: "proporzionale" | "sessanta_quaranta";
  dataInizio?: string;
  dataFine?: string;
  note?: string;
}): Promise<Ripartizione> {
  const res = await fetch("/api/ripartizioni", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await handle(res);
  return data.ripartizione as Ripartizione;
}

export async function fetchRipartizione(
  id: number,
): Promise<{ ripartizione: Ripartizione; quote: Quota[] }> {
  const res = await fetch(`/api/ripartizioni/${id}`, { cache: "no-store" });
  return handle(res);
}

export async function deleteRipartizione(id: number): Promise<void> {
  const res = await fetch(`/api/ripartizioni/${id}`, { method: "DELETE" });
  await handle(res);
}
