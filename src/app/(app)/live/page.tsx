import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { displayName, listStories } from "@/lib/data";
import { fmtDate } from "@/lib/status";

export default async function LivePage({ searchParams }: { searchParams: Promise<{ toon?: string }> }) {
  const { toon } = await searchParams;
  const supabase = await createClient();
  const merk = await getBrandFilter();
  const all = await listStories(supabase, merk);
  const status = toon === "afgevallen" ? "geen_interesse" : "live";
  const rows = all.filter((s) => s.status === status)
    .sort((a, b) => (b.publish_date ?? b.updated_at).localeCompare(a.publish_date ?? a.updated_at));
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-xl font-semibold">{status === "live" ? "Live verhalen" : "Geen interesse / afgevallen"}</h1>
        <Link href="/live" className={status === "live" ? "btn" : "btn-secondary"}>Live</Link>
        <Link href="/live?toon=afgevallen" className={status !== "live" ? "btn" : "btn-secondary"}>Afgevallen</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr><th className="p-3">Datum</th><th className="p-3">Bedrijf</th><th className="p-3">Ondernemer(s)</th><th className="p-3">Merk</th><th className="p-3">Links</th></tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="p-3 whitespace-nowrap">{fmtDate(s.publish_date)}</td>
                <td className="p-3"><Link href={`/verhalen/${s.id}`} className="font-medium text-firm24 hover:underline">{displayName(s)}</Link></td>
                <td className="p-3">{(s.story_people ?? []).map((p) => p.name).join(", ")}</td>
                <td className="p-3">{s.brand === "ligo" ? "Ligo" : "Firm24"} · {s.language.toUpperCase()}</td>
                <td className="space-x-2 p-3 text-xs">
                  {s.live_url && <a className="text-firm24 hover:underline" href={s.live_url} target="_blank">Verhaal</a>}
                  {s.linkedin_url && <a className="text-firm24 hover:underline" href={s.linkedin_url} target="_blank">LinkedIn</a>}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-400">Nog niets.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
