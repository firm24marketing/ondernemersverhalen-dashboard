"use client";
import { useState } from "react";
import type { Lang } from "@/lib/interview";
import type { Brand } from "@/lib/types";
import { IconDoc } from "./icons";

/**
 * Downloadt verhaal + interview als één Word-bestand (voor mail 3 aan de ondernemer).
 * Gebruikt de opgeslagen versie van het verhaal: sla eerst op als je net iets hebt aangepast.
 */
export function StoryDocxButton({ lang, brand, company, names, story, answers }: {
  lang: Lang; brand: Brand; company: string; names: string[]; story: string; answers: string[];
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function make() {
    setBusy(true); setErr(null);
    try {
      const { buildStoryDocx, storyFileName } = await import("@/lib/storyDocx");
      const input = {
        lang, brand, story, answers,
        company: company || "[Bedrijfsnaam]",
        names: names.length ? names : ["[Naam ondernemer]"],
      };
      const blob = await buildStoryDocx(input);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = storyFileName(input); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setErr(`Word maken mislukt: ${e instanceof Error ? e.message : e}`);
    } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" className="btn-secondary" disabled={busy || !story.trim()} onClick={make}
        title={story.trim() ? "Verhaal + interview als Word-bestand (opgeslagen versie)" : "Er is nog geen opgeslagen verhaal"}>
        <IconDoc /> {busy ? "Bezig…" : "Download verhaal (Word)"}
      </button>
      {err && <span className="text-xs text-rose-600">{err}</span>}
    </div>
  );
}
