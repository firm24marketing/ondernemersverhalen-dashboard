export function Meter({ label, used, limit, unit }: { label: string; used: number; limit: number; unit: string }) {
  const pct = Math.min(100, (used / limit) * 100);
  const color = pct > 85 ? "bg-rose-500" : pct > 65 ? "bg-amber-500" : "bg-firm24";
  return (
    <div title={`${label}: ${used.toFixed(1)} van ${limit} ${unit} (gratis limiet Supabase)`}>
      <div className="mb-1 flex justify-between text-[11px] text-gray-500">
        <span>{label}</span>
        <span className="tabular-nums">{used < 10 ? used.toFixed(1) : used.toFixed(0)} {unit} van {limit >= 1000 ? `${limit / 1000} GB` : `${limit} ${unit}`}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(pct, 1.5)}%` }} />
      </div>
    </div>
  );
}
