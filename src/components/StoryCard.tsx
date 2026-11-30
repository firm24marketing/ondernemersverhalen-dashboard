import Link from "next/link";
import type { Story } from "@/lib/types";
import { displayName } from "@/lib/data";
import { fmtDate } from "@/lib/status";

export function StoryCard({ s }: { s: Story }) {
  const names = (s.story_people ?? []).map((p) => p.name).join(" & ");
  const overdue = s.follow_up_at && s.follow_up_at < new Date().toISOString().slice(0, 10);
  return (
    <Link href={`/verhalen/${s.id}`} className="card block space-y-1.5 p-3 text-sm shadow-sm hover:border-firm24/50">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 shrink-0 rounded-full ${s.brand === "ligo" ? "bg-ligo" : "bg-firm24"}`} title={s.brand} />
        <span className="truncate font-medium">{displayName(s)}</span>
        {s.language === "en" && <span className="rounded bg-gray-100 px-1 text-[10px] font-medium text-gray-600">EN</span>}
      </div>
      {s.company_name && names && <div className="truncate text-xs text-gray-500">{names}</div>}
      <div className="flex flex-wrap gap-1 text-[11px]">
        {!s.photo_ok && ["antwoorden_ontvangen","verhaal_schrijven","verhaal_check","bij_ondernemer","aanpassingen","akkoord","ingepland"].includes(s.status) && (
          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">Foto nog</span>
        )}
        {s.follow_up_at && (
          <span className={`rounded px-1.5 py-0.5 ${overdue ? "bg-rose-50 text-rose-700" : "bg-gray-50 text-gray-600"}`}>
            Actie {fmtDate(s.follow_up_at)}
          </span>
        )}
        {s.publish_date && <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">Live {fmtDate(s.publish_date)}</span>}
        {s.status_note && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">{s.status_note}</span>}
      </div>
    </Link>
  );
}
