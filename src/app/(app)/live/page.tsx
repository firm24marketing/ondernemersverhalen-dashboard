import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { displayName, listStories } from "@/lib/data";
import { initialsOf } from "@/components/StoryCard";
import { IconExternal, IconSearch } from "@/components/icons";

const fmt = (d: string | null) => d ? new Date(d + "T12:00:00").toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" }) : "–";

export default async function LivePage({ searchParams }: { searchParams: Promise<{ toon?: string; q?: string }> }) {
  const { toon, q } = await searchParams;
  const supabase = await createClient();
  const merk = await getBrandFilter();
  const afgevallen = toon === "afgevallen";
  const rows = (await listStories(supabase, merk, { q, statuses: [afgevallen ? "geen_interesse" : "live"] }))
    .sort((a, b) => (b.publish_date ?? b.updated_at).localeCompare(a.publish_date ?? a.updated_at));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{afgevallen ? "Afgevallen" : "Live verhalen"}</h1>
          <p className="text-sm text-gray-500">{rows.length} {afgevallen ? "aanmeldingen zonder verhaal" : "gepubliceerde verhalen"}</p>
        </div>
        <form className="relative w-64">
          {afgevallen && <input type="hidden" name="toon" value="afgevallen" />}
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input name="q" defaultValue={q} placeholder="Zoeken" className="input pl-9" />
        </form>
        <div className="inline-flex rounded-xl bg-gray-200/60 p-1 text-sm">
          <Link href="/live" className={`rounded-lg px-4 py-1.5 ${!afgevallen ? "bg-white font-medium shadow-sm" : "text-gray-600"}`}>Live</Link>
          <Link href="/live?toon=afgevallen" className={`rounded-lg px-4 py-1.5 ${afgevallen ? "bg-white font-medium shadow-sm" : "text-gray-600"}`}>Afgevallen</Link>
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50/80 text-left text-xs font-medium text-gray-500">
            <tr>
              <th className="px-4 py-3">{afgevallen ? "Laatste status" : "Gepubliceerd"}</th>
              <th className="px-4 py-3">Bedrijf</th>
              <th className="px-4 py-3">Merk</th>
              <th className="px-4 py-3 text-right">Links</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((s) => {
              const names = (s.story_people ?? []).map((p) => p.name);
              return (
                <tr key={s.id} className="group hover:bg-gray-50/70">
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500">{afgevallen ? <span className="line-clamp-1 max-w-56" title={s.status_note ?? ""}>{s.status_note ?? "–"}</span> : fmt(s.publish_date)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/verhalen/${s.id}`} className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${s.brand === "ligo" ? "bg-ligo/10 text-ligo" : "bg-firm24/10 text-firm24"}`}>{initialsOf(names[0] ?? displayName(s))}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900 group-hover:text-firm24">{displayName(s)}</span>
                        <span className="block truncate text-xs text-gray-500">{names.join(" & ")}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{s.brand === "ligo" ? "Ligo" : "Firm24"} · {s.language.toUpperCase()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {s.live_url && <a href={s.live_url} target="_blank" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-firm24 hover:bg-firm24/10">Verhaal <IconExternal className="h-3 w-3" /></a>}
                      {s.linkedin_url && <a href={s.linkedin_url} target="_blank" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-firm24 hover:bg-firm24/10">LinkedIn <IconExternal className="h-3 w-3" /></a>}
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={4} className="p-10 text-center text-gray-400">Niets gevonden.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
