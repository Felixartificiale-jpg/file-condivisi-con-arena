const euroFmt = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});

const numeroFmt = new Intl.NumberFormat("it-IT", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

const percentFmt = new Intl.NumberFormat("it-IT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatoEuro(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n)) return "—";
  return euroFmt.format(n);
}

export function formatoNumero(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n)) return "—";
  return numeroFmt.format(n);
}

export function formatoPercentuale(
  value: number | string | null | undefined,
): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n)) return "—";
  return `${percentFmt.format(n)} %`;
}

export function formatoData(value: string | null | undefined): string {
  if (!value) return "—";
  // Accetta date in formato YYYY-MM-DD
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("it-IT");
}
