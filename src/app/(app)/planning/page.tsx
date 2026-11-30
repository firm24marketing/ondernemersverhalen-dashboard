import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { displayName, listStories } from "@/lib/data";
import { fmtDate, publishSlots, statusInfo } from "@/lib/status";
import { setPublishDate } from "../verhalen/actions";

export default async function PlanningPage() {
  const supabase = await createClient();
  const merk = await getBrandFilter();
  const twoWeeksAgo = new Date(Date.now() - 14 * 864e5);
  const UNPLANNED = ["akkoord", "aanpassingen", "bij_ondernemer", "verhaal_check", "verhaal_schrijven"];
  const [dated, open] = await Promise.all([
    listStories(supabase, merk, { publishedFrom: twoWeeksAgo.toISOString().slice(0, 10) }),
    listStories(supabase, merk, { statuses: UNPLANNED }),
  ]);
  const stories = [...dated, ...open.filter((s) => !dated.some((d) => d.id === s.id))];
  const slots = publishSlots(12, twoWeeksAgo);
  const today = new Date().toISOString().slice(0, 10);
  const byDate = new Map<string, typeof stories>();
  for (const s of stories) {
    if (!s.publish_date || s.status === "geen_interesse") continue;
    byDate.set(s.publish_date, [...(byDate.get(s.publish_date) ?? []), s]);
  }
  // ook datums buiten dinsdag/donderdag tonen
  const extra = [...byDate.keys()].filter((d) => d >= slots[0] && !slots.includes(d));
  const allDates = [...slots, ...extra].sort();
  const brandsShown = merk === "alle" ? ["firm24", "ligo"] : [merk];
  const freeSlots = slots.filter((d) => d >= today && brandsShown.some((b) => !(byDate.get(d) ?? []).some((s) => s.brand === b)));
  const unplanned = stories.filter((s) => !s.publish_date && UNPLANNED.includes(s.status));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <h1 className="text-xl font-semibold">Planning</h1>
        <p className="text-sm text-gray-500">Publicatie op dinsdag en donderdag. Lege toekomstige slots zijn oranje gemarkeerd.</p>
        <div className="card divide-y">
          {allDates.map((d) => {
            const items = byDate.get(d) ?? [];
            const past = d < today;
            const empty = !past && items.length === 0;
            return (
              <div key={d} className={`flex items-start gap-4 p-3 text-sm ${past ? "opacity-60" : ""} ${empty ? "bg-orange-50/60" : ""}`}>
                <div className={`w-36 shrink-0 ${d === today ? "font-semibold text-firm24" : ""}`}>{fmtDate(d)}</div>
                <div className="flex-1 space-y-1">
                  {items.map((s) => (
                    <Link key={s.id} href={`/verhalen/${s.id}?tab=strapi`} className="flex items-center gap-2 hover:underline">
                      <span className={`h-2 w-2 rounded-full ${s.brand === "ligo" ? "bg-ligo" : "bg-firm24"}`} />
                      <span className="font-medium">{displayName(s)}</span>
                      <span className="text-gray-500">{(s.story_people ?? []).map((p) => p.name).join(" & ")}</span>
                      <span className={`rounded px-1.5 text-[11px] ${statusInfo(s.status).color}`}>{statusInfo(s.status).label}</span>
                      {!s.photo_ok && <span className="rounded bg-rose-50 px-1.5 text-[11px] text-rose-700">Foto nog</span>}
                      {!s.cms_id && s.status !== "live" && <span className="rounded bg-gray-100 px-1.5 text-[11px] text-gray-600">Nog niet in CMS</span>}
                    </Link>
                  ))}
                  {empty && <span className="text-xs text-orange-700">Vrij</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="pt-1 text-lg font-semibold">Nog in te plannen</h2>
        {unplanned.length === 0 && <p className="text-sm text-gray-400">Niets op dit moment.</p>}
        {unplanned.map((s) => (
          <form key={s.id} action={setPublishDate} className="card space-y-2 p-3 text-sm">
            <input type="hidden" name="id" value={s.id} />
            <Link href={`/verhalen/${s.id}`} className="font-medium hover:underline">{displayName(s)}</Link>
            <div className="text-xs text-gray-500">{statusInfo(s.status).label}{s.approved_at ? ` · akkoord ${fmtDate(s.approved_at)}` : ""}</div>
            <div className="flex gap-2">
              <select name="publish_date" className="input">
                {freeSlots.map((d) => <option key={d} value={d}>{fmtDate(d)}</option>)}
              </select>
              <button className="btn-secondary">Plan</button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
