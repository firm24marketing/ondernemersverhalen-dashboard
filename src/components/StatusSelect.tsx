"use client";
import { useState, useTransition } from "react";
import { STATUSES } from "@/lib/status";
import type { StoryStatus } from "@/lib/types";
import { moveStory } from "@/app/(app)/verhalen/actions";
import { IconCheck } from "./icons";

/** Statuskeuze die direct opslaat bij wijzigen, met zichtbare bevestiging of foutmelding. */
export function StatusSelect({ storyId, value }: { storyId: string; value: StoryStatus }) {
  const [current, setCurrent] = useState(value);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const info = STATUSES.find((s) => s.key === current)!;

  function change(next: StoryStatus) {
    const prev = current;
    setCurrent(next);
    setMsg(null);
    start(async () => {
      const res = await moveStory(storyId, next);
      if (res.ok) {
        setMsg({ ok: true, text: "Opgeslagen" });
        setTimeout(() => setMsg(null), 2000);
      } else {
        setCurrent(prev);
        setMsg({ ok: false, text: res.error ?? "Opslaan mislukt" });
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      {msg && (
        <span className={`inline-flex items-center gap-1 text-xs ${msg.ok ? "text-green-700" : "text-rose-700"}`}>
          {msg.ok && <IconCheck className="h-3.5 w-3.5" />}{msg.text}
        </span>
      )}
      <label className={`relative inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white py-1.5 pr-8 pl-3 text-sm shadow-xs transition hover:border-gray-300 ${pending ? "opacity-60" : ""}`}>
        <span className={`h-2 w-2 rounded-full ${info.dot}`} />
        <span className="font-medium text-gray-800">{pending ? "Opslaan…" : info.label}</span>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-400"><path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
        <select value={current} disabled={pending} onChange={(e) => change(e.target.value as StoryStatus)}
          className="absolute inset-0 cursor-pointer opacity-0" aria-label="Status">
          {STATUSES.filter((s) => !s.hidden || s.key === current).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </label>
    </div>
  );
}
