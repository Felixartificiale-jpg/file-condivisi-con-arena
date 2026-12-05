export default function RuoloBadge({
  produttore,
  consumatore,
}: {
  produttore: boolean;
  consumatore: boolean;
}) {
  let label = "—";
  let className = "bg-slate-100 text-slate-500";
  if (produttore && consumatore) {
    label = "Produttore · Consumatore";
    className = "bg-violet-100 text-violet-700";
  } else if (produttore) {
    label = "Produttore";
    className = "bg-amber-100 text-amber-700";
  } else if (consumatore) {
    label = "Consumatore";
    className = "bg-sky-100 text-sky-700";
  }
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
