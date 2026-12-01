import type { Brand, StoryStatus } from "./types";

export const STATUSES: { key: StoryStatus; label: string; color: string; dot: string; hidden?: boolean }[] = [
  { key: "aangemeld", label: "Aangemeld", color: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
  { key: "vragenlijst_gestuurd", label: "Vragenlijst gestuurd", color: "bg-slate-100 text-slate-700", dot: "bg-slate-500" },
  { key: "antwoorden_ontvangen", label: "Antwoorden binnen", color: "bg-amber-100 text-amber-800", dot: "bg-amber-500", hidden: true },
  { key: "verhaal_schrijven", label: "Verhaal maken", color: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
  { key: "verhaal_check", label: "Verhaal gemaakt", color: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-500" },
  { key: "bij_ondernemer", label: "Bij ondernemer", color: "bg-violet-100 text-violet-800", dot: "bg-violet-500" },
  { key: "aanpassingen", label: "Aanpassingen", color: "bg-rose-100 text-rose-800", dot: "bg-rose-500" },
  { key: "akkoord", label: "Akkoord", color: "bg-sky-100 text-sky-800", dot: "bg-sky-500" },
  { key: "ingepland", label: "Ingepland", color: "bg-blue-100 text-blue-800", dot: "bg-blue-600" },
  { key: "live", label: "Live", color: "bg-green-100 text-green-800", dot: "bg-green-500" },
  { key: "geen_interesse", label: "Geen interesse", color: "bg-gray-100 text-gray-500", dot: "bg-gray-300" },
];

/** Alle statussen die in de pipeline horen (ook de verborgen, zodat oude verhalen niet wegvallen). */
export const PIPELINE: StoryStatus[] = STATUSES.map((s) => s.key).filter(
  (k) => k !== "live" && k !== "geen_interesse",
);

/** Statussen die je kunt kiezen. "Antwoorden binnen" is uitgezet (1-12-2026). "verhaal_check" is sinds 1-12-2026 "Verhaal gemaakt": de geplande verhalentaak zet een geschreven verhaal hier neer. */
export const SELECTABLE = STATUSES.filter((s) => !s.hidden);

/** Kolommen in de pipeline. */
export const PIPELINE_COLUMNS: StoryStatus[] = PIPELINE.filter((k) => !STATUSES.find((s) => s.key === k)?.hidden);

/** In welke kolom een verhaal staat; de verborgen status "Antwoorden binnen" valt onder "Verhaal maken". */
export const columnOf = (s: StoryStatus): StoryStatus =>
  s === "antwoorden_ontvangen" ? "verhaal_schrijven" : s;

export const statusInfo = (s: StoryStatus) => STATUSES.find((x) => x.key === s)!;

export const BRANDS: { key: Brand; label: string; dot: string }[] = [
  { key: "firm24", label: "Firm24", dot: "bg-firm24" },
  { key: "ligo", label: "Ligo", dot: "bg-ligo" },
];

export function peopleNames(names: string[], lang: "nl" | "en" = "nl") {
  const and = lang === "en" ? "and" : "en";
  if (names.length <= 1) return names[0] ?? "";
  return names.slice(0, -1).join(", ") + ` ${and} ` + names[names.length - 1];
}

export function fmtDate(d: string | null | undefined) {
  if (!d) return "–";
  return new Date(d + (d.length === 10 ? "T12:00:00" : "")).toLocaleDateString("nl-NL", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " en ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Volgende publicatieslots (dinsdag en donderdag) vanaf vandaag. */
export function publishSlots(weeks = 10, from = new Date()): string[] {
  const out: string[] = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  for (let i = 0; i < weeks * 7; i++) {
    if (d.getDay() === 2 || d.getDay() === 4) out.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return out;
}
