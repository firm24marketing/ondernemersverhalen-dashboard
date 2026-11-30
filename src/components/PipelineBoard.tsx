"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Story, StoryStatus } from "@/lib/types";
import { PIPELINE, STATUSES, statusInfo } from "@/lib/status";
import { moveStory } from "@/app/(app)/verhalen/actions";
import { StoryCard } from "./StoryCard";

/**
 * Pipeline met slepen: pak een kaart op en laat hem los in een andere kolom.
 * Onderaan verschijnen tijdens het slepen ook "Live" en "Geen interesse" als dropzone.
 */
export function PipelineBoard({ stories: initial, order = "nieuw" }: { stories: Story[]; order?: "nieuw" | "oud" }) {
  const [stories, setStories] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<StoryStatus | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [, start] = useTransition();
  const dragged = useRef(false);

  useEffect(() => setStories(initial), [initial]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }, [toast]);

  function drop(status: StoryStatus) {
    const id = dragId;
    setOver(null); setDragId(null);
    if (!id) return;
    const s = stories.find((x) => x.id === id);
    if (!s || s.status === status) return;
    const prev = stories;
    // optimistisch: direct verplaatsen; live/geen interesse verdwijnen uit de pipeline
    setStories((list) => PIPELINE.includes(status)
      ? list.map((x) => (x.id === id ? { ...x, status } : x))
      : list.filter((x) => x.id !== id));
    start(async () => {
      const res = await moveStory(id, status);
      if (res.ok) setToast({ ok: true, text: `${s.company_name ?? s.story_people?.[0]?.name ?? "Verhaal"} → ${statusInfo(status).label}` });
      else { setStories(prev); setToast({ ok: false, text: res.error ?? "Verplaatsen mislukt" }); }
    });
  }

  const zoneProps = (status: StoryStatus) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== status) setOver(status); },
    onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver((o) => (o === status ? null : o)); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); drop(status); },
  });

  return (
    <>
      <div className="-mx-8 overflow-x-auto px-8 pb-6">
        <div className="flex gap-4">
          {PIPELINE.map((key) => {
            const col = stories.filter((s) => s.status === key).sort((a, b) => {
              const x = a.last_activity ?? "", y = b.last_activity ?? "";
              return order === "oud" ? x.localeCompare(y) : y.localeCompare(x);
            });
            const info = statusInfo(key);
            const active = over === key && dragId && stories.find((s) => s.id === dragId)?.status !== key;
            return (
              <section key={key} {...zoneProps(key)}
                className={`flex min-h-48 w-72 shrink-0 flex-col rounded-2xl p-2 transition ${active ? "bg-firm24/10 ring-2 ring-firm24/40" : "bg-gray-100/70"}`}>
                <div className="flex items-center gap-2 px-2 pt-1 pb-2.5">
                  <span className={`h-2 w-2 rounded-full ${info.dot}`} />
                  <span className="text-sm font-medium text-gray-700">{info.label}</span>
                  <span className="ml-auto rounded-full bg-white px-2 text-xs font-medium text-gray-500 tabular-nums">{col.length}</span>
                </div>
                <div className="flex-1 space-y-2">
                  {col.map((s) => (
                    <div key={s.id} draggable
                      onDragStart={(e) => { dragged.current = true; setDragId(s.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); }}
                      onDragEnd={() => { setDragId(null); setOver(null); setTimeout(() => (dragged.current = false), 50); }}
                      onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); } }}
                      className={`cursor-grab active:cursor-grabbing ${dragId === s.id ? "opacity-40" : ""}`}>
                      <StoryCard s={s} />
                    </div>
                  ))}
                  {col.length === 0 && (
                    <div className={`rounded-xl border border-dashed p-4 text-center text-xs ${active ? "border-firm24/50 text-firm24" : "border-gray-300/80 text-gray-400"}`}>
                      {dragId ? "Laat hier los" : "Niets in deze fase"}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Extra dropzones tijdens slepen */}
      <div className={`fixed inset-x-0 bottom-6 z-20 flex justify-center gap-3 transition ${dragId ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        {(["live", "geen_interesse"] as StoryStatus[]).map((k) => {
          const info = STATUSES.find((s) => s.key === k)!;
          return (
            <div key={k} {...zoneProps(k)}
              className={`flex items-center gap-2 rounded-xl border-2 border-dashed px-6 py-3 text-sm font-medium shadow-lg backdrop-blur transition ${over === k ? "border-firm24 bg-firm24/10 text-firm24" : "border-gray-300 bg-white/90 text-gray-600"}`}>
              <span className={`h-2 w-2 rounded-full ${info.dot}`} /> Naar {info.label}
            </div>
          );
        })}
      </div>

      {toast && (
        <div className={`fixed right-6 bottom-6 z-30 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${toast.ok ? "bg-gray-900" : "bg-rose-600"}`}>
          {toast.ok ? "✓ " : ""}{toast.text}
        </div>
      )}
    </>
  );
}
