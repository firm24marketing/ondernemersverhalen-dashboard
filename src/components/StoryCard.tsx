import Link from "next/link";
import type { Story } from "@/lib/types";
import { displayName } from "@/lib/data";
import { IconClock } from "./icons";

const short = (d: string) => {
  const dt = new Date(d + "T12:00:00");
  return dt.toLocaleDateString("nl-NL", dt.getFullYear() === new Date().getFullYear()
    ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
};

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "?";
}

export function StoryCard({ s }: { s: Story }) {
  const names = (s.story_people ?? []).map((p) => p.name);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = !!s.follow_up_at && s.follow_up_at < today;
  const days = s.last_activity ? Math.floor((Date.parse(today) - Date.parse(s.last_activity)) / 864e5) : null;
  const ageTone = days === null ? "text-gray-400" : days >= 60 ? "text-rose-600" : days >= 30 ? "text-amber-600" : "text-gray-500";
  const needsPhoto = !s.photo_ok && ["antwoorden_ontvangen", "verhaal_schrijven", "verhaal_check", "bij_ondernemer", "aanpassingen", "akkoord", "ingepland"].includes(s.status);
  return (
    <Link href={`/verhalen/${s.id}`}
      className="group block rounded-xl border border-gray-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,.04)] transition hover:-translate-y-px hover:border-firm24/40 hover:shadow-md">
      <div className="flex items-start gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${s.brand === "ligo" ? "bg-ligo/10 text-ligo" : "bg-firm24/10 text-firm24"}`}>
          {initialsOf(names[0] ?? displayName(s))}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-gray-900 group-hover:text-firm24">{displayName(s)}</span>
            {s.language === "en" && <span className="rounded bg-gray-100 px-1 text-[10px] font-semibold text-gray-500">EN</span>}
          </div>
          {s.company_name && names.length > 0 && <div className="truncate text-xs text-gray-500">{names.join(" & ")}</div>}
        </div>
      </div>
      {s.last_activity !== undefined && (
        <div className={`mt-2 flex items-center gap-1 text-[11px] ${ageTone}`} title="Laatste activiteit: datum of statuswijziging/notitie">
          <IconClock className="h-3 w-3" />
          {s.last_activity ? <>Laatst {short(s.last_activity)}{days !== null && days >= 1 ? ` · ${days} ${days === 1 ? "dag" : "dagen"} geleden` : " · vandaag"}</> : "Geen datum bekend"}
        </div>
      )}
      {(needsPhoto || s.follow_up_at || s.publish_date || s.status_note) && (
        <div className="mt-2.5 flex flex-wrap gap-1 text-[11px]">
          {s.publish_date && <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">Live {short(s.publish_date)}</span>}
          {needsPhoto && <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-rose-700">Foto nog</span>}
          {s.follow_up_at && (
            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 ${overdue ? "bg-rose-50 text-rose-700" : "bg-gray-50 text-gray-600"}`}>
              <IconClock className="h-3 w-3" />{short(s.follow_up_at)}
            </span>
          )}
          {s.status_note && !(needsPhoto && /^foto nog$/i.test(s.status_note.trim())) && <span className="max-w-full truncate rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800">{s.status_note}</span>}
        </div>
      )}
    </Link>
  );
}
