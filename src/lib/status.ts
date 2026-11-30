import type { Brand, StoryStatus } from "./types";

export const STATUSES: { key: StoryStatus; label: string; color: string }[] = [
  { key: "aangemeld", label: "Aangemeld", color: "bg-gray-100 text-gray-700" },
  { key: "vragenlijst_gestuurd", label: "Vragenlijst gestuurd", color: "bg-slate-100 text-slate-700" },
  { key: "antwoorden_ontvangen", label: "Antwoorden binnen", color: "bg-amber-100 text-amber-800" },
  { key: "verhaal_schrijven", label: "Verhaal maken", color: "bg-orange-100 text-orange-800" },
  { key: "verhaal_check", label: "Eigen check", color: "bg-orange-100 text-orange-800" },
  { key: "bij_ondernemer", label: "Bij ondernemer", color: "bg-violet-100 text-violet-800" },
  { key: "aanpassingen", label: "Aanpassingen", color: "bg-rose-100 text-rose-800" },
  { key: "akkoord", label: "Akkoord", color: "bg-sky-100 text-sky-800" },
  { key: "ingepland", label: "Ingepland", color: "bg-blue-100 text-blue-800" },
  { key: "live", label: "Live", color: "bg-green-100 text-green-800" },
  { key: "geen_interesse", label: "Geen interesse", color: "bg-gray-100 text-gray-500" },
];

export const PIPELINE: StoryStatus[] = STATUSES.map((s) => s.key).filter(
  (k) => k !== "live" && k !== "geen_interesse",
);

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
