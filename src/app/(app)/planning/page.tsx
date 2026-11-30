import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { displayName, listStories } from "@/lib/data";
import { fmtDate, publishSlots, statusInfo } from "@/lib/status";
import { setPublishDate } from "../verhalen/actions";
import { SubmitButton } from "@/components/SubmitButton";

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
  const allDates = [...slots, ...extra].sort().filter((d) => d >= today || (byDate.get(d) ?? []).length > 0);
  const brandsShown = merk === "alle" ? ["firm24", "ligo"] : [merk];
  const freeSlots = slots.filter((d) => d >= today && brandsShown.some((b) => !(byDate.get(d) ?? []).some((s) => s.brand === b)));
  const unplanned = stories.filter((s) => !s.publish_date && UNPLANNED.includes(s.status));

  const dayName = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("nl-NL", { weekday: "short" });
  const dayNum = (d: string) => new Date(d + "T12:00:00").getDate();
  const month = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("nl-NL", { month: "short" });
  const freeCount = slots.filter((d) => d >= today && !(byDate.get(d) ?? []).length).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Planning</h1>
        <p className="text-sm text-gray-500">Publicatie op dinsdag en donderdag · {freeCount} vrije plekken in de komende weken</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card divide-y divide-gray-100 overflow-hidden lg:col-span-2">
          {allDates.map((d) => {
            const items = byDate.get(d) ?? [];
            const past = d < today;
            const empty = !past && items.length === 0;
            return (
              <div key={d} className={`flex items-center gap-4 px-4 py-3 ${past ? "opacity-50" : ""}`}>
                <div className={`flex w-14 shrink-0 flex-col items-center rounded-lg py-1.5 ${d === today ? "bg-firm24 text-white" : empty ? "bg-orange-50 text-orange-700" : "bg-gray-50 text-gray-700"}`}>
                  <span className="text-[10px] font-medium uppercase opacity-80">{dayName(d)}</span>
                  <span className="text-lg leading-none font-semibold">{dayNum(d)}</span>
                  <span className="text-[10px] opacity-80">{month(d)}</span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  {items.map((s) => (
                    <Link key={s.id} href={`/verhalen/${s.id}`} className="group flex flex-wrap items-center gap-2 text-sm">
                      <span className={`h-2 w-2 rounded-full ${s.brand === "ligo" ? "bg-ligo" : "bg-firm24"}`} />
                      <span className="font-medium text-gray-900 group-hover:text-firm24">{displayName(s)}</span>
                      <span className="text-gray-500">{(s.story_people ?? []).map((p) => p.name).join(" & ")}</span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[11px] ${statusInfo(s.status).color}`}>{statusInfo(s.status).label}</span>
                      {!s.photo_ok && s.status !== "live" && <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-700">Foto nog</span>}
                    </Link>
                  ))}
                  {empty && <span className="text-sm text-orange-700">Nog vrij</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          <h2 className="section-title px-1">Nog in te plannen <span className="ml-1 rounded-full bg-gray-200/70 px-2 text-xs font-medium text-gray-600">{unplanned.length}</span></h2>
          {unplanned.length === 0 && <div className="card p-6 text-center text-sm text-gray-400">Alles is ingepland 🎉</div>}
          {unplanned.map((s) => (
            <form key={s.id} action={setPublishDate} className="card space-y-3 p-4 text-sm">
              <input type="hidden" name="id" value={s.id} />
              <div>
                <Link href={`/verhalen/${s.id}`} className="font-medium text-gray-900 hover:text-firm24">{displayName(s)}</Link>
                <div className="text-xs text-gray-500">{statusInfo(s.status).label}{s.approved_at ? ` · akkoord ${fmtDate(s.approved_at)}` : ""}</div>
              </div>
              <div className="flex gap-2">
                <select name="publish_date" className="input">
                  {freeSlots.map((d) => <option key={d} value={d}>{fmtDate(d)}</option>)}
                </select>
                <SubmitButton className="btn-secondary">Inplannen</SubmitButton>
              </div>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
