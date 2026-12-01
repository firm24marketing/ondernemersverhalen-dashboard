"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Story, StoryStatus } from "@/lib/types";
import { PIPELINE, PIPELINE_COLUMNS, SELECTABLE, columnOf, statusInfo } from "@/lib/status";
import { moveStories, moveStory } from "@/app/(app)/verhalen/actions";
import { StoryCard } from "./StoryCard";
import { IconCheck } from "./icons";

/**
 * Pipeline met slepen én selecteren.
 * - Slepen: pak een kaart op en laat hem los in een andere kolom (of onderaan op Live / Geen interesse).
 * - Selecteren: zet "Selecteren" aan, vink kaarten aan (of een hele kolom) en verplaats ze in één keer.
 */
export function PipelineBoard({ stories: initial, order = "nieuw" }: { stories: Story[]; order?: "nieuw" | "oud" }) {
  const [stories, setStories] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<StoryStatus | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<StoryStatus>("geen_interesse");
  const [busy, start] = useTransition();
  const dragged = useRef(false);

  useEffect(() => setStories(initial), [initial]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }, [toast]);

  const sorted = (key: StoryStatus) => stories.filter((s) => columnOf(s.status) === key).sort((a, b) => {
    const x = a.last_activity ?? "", y = b.last_activity ?? "";
    return order === "oud" ? x.localeCompare(y) : y.localeCompare(x);
  });

  const apply = (ids: string[], status: StoryStatus) =>
    setStories((list) => PIPELINE.includes(status)
      ? list.map((x) => (ids.includes(x.id) ? { ...x, status } : x))
      : list.filter((x) => !ids.includes(x.id)));

  function drop(status: StoryStatus) {
    const id = dragId;
    setOver(null); setDragId(null);
    if (!id) return;
    const s = stories.find((x) => x.id === id);
    if (!s || columnOf(s.status) === status) return;
    const prev = stories;
    apply([id], status);
    start(async () => {
      const res = await moveStory(id, status);
      if (res.ok) setToast({ ok: true, text: `${s.company_name ?? s.story_people?.[0]?.name ?? "Verhaal"} → ${statusInfo(status).label}` });
      else { setStories(prev); setToast({ ok: false, text: res.error ?? "Verplaatsen mislukt" }); }
    });
  }

  function bulkMove() {
    const ids = [...selected];
    if (!ids.length) return;
    const prev = stories;
    apply(ids, target);
    setSelected(new Set());
    start(async () => {
      const res = await moveStories(ids, target);
      if (res.ok) { setToast({ ok: true, text: `${res.count ?? ids.length} verhalen → ${statusInfo(target).label}` }); setSelecting(false); }
      else { setStories(prev); setToast({ ok: false, text: res.error ?? "Verplaatsen mislukt" }); }
    });
  }

  const toggle = (id: string) => setSelected((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleColumn = (ids: string[]) => setSelected((cur) => {
    const n = new Set(cur);
    const all = ids.every((id) => n.has(id));
    ids.forEach((id) => (all ? n.delete(id) : n.add(id)));
    return n;
  });

  const zoneProps = (status: StoryStatus) => ({
    onDragOver: (e: React.DragEvent) => { if (selecting) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== status) setOver(status); },
    onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver((o) => (o === status ? null : o)); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); drop(status); },
  });

  return (
    <>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => { setSelecting((v) => !v); setSelected(new Set()); }}
          className={selecting ? "btn" : "btn-secondary"}>
          {selecting ? "Klaar met selecteren" : "Selecteren"}
        </button>
        {selecting && <span className="text-sm text-gray-500">Klik op kaarten om ze aan te vinken, of gebruik &ldquo;Alles&rdquo; bij een kolom.</span>}
      </div>

      <div className="-mx-8 overflow-x-auto px-8 pb-24">
        <div className="flex gap-4">
          {PIPELINE_COLUMNS.map((key) => {
            const col = sorted(key);
            const info = statusInfo(key);
            const active = !selecting && over === key && dragId && columnOf(stories.find((s) => s.id === dragId)?.status ?? key) !== key;
            const allSel = col.length > 0 && col.every((s) => selected.has(s.id));
            return (
              <section key={key} {...zoneProps(key)}
                className={`flex min-h-48 w-72 shrink-0 flex-col rounded-2xl p-2 transition ${active ? "bg-firm24/10 ring-2 ring-firm24/40" : "bg-gray-100/70"}`}>
                <div className="flex items-center gap-2 px-2 pt-1 pb-2.5">
                  <span className={`h-2 w-2 rounded-full ${info.dot}`} />
                  <span className="text-sm font-medium text-gray-700">{info.label}</span>
                  {selecting && col.length > 0 && (
                    <button type="button" onClick={() => toggleColumn(col.map((s) => s.id))}
                      className="ml-auto rounded-md px-1.5 py-0.5 text-xs font-medium text-firm24 hover:bg-firm24/10">
                      {allSel ? "Niets" : "Alles"}
                    </button>
                  )}
                  <span className={`${selecting && col.length > 0 ? "" : "ml-auto"} rounded-full bg-white px-2 text-xs font-medium text-gray-500 tabular-nums`}>{col.length}</span>
                </div>
                <div className="flex-1 space-y-2">
                  {col.map((s) => {
                    const isSel = selected.has(s.id);
                    return (
                      <div key={s.id} draggable={!selecting}
                        onDragStart={(e) => { dragged.current = true; setDragId(s.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); }}
                        onDragEnd={() => { setDragId(null); setOver(null); setTimeout(() => (dragged.current = false), 50); }}
                        onClickCapture={(e) => {
                          if (selecting) { e.preventDefault(); e.stopPropagation(); toggle(s.id); return; }
                          if (dragged.current) { e.preventDefault(); e.stopPropagation(); }
                        }}
                        className={`relative rounded-xl transition ${selecting ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"} ${dragId === s.id ? "opacity-40" : ""} ${isSel ? "ring-2 ring-firm24" : ""}`}>
                        {selecting && (
                          <span className={`absolute top-3 right-3 z-10 flex h-5 w-5 items-center justify-center rounded-md border ${isSel ? "border-firm24 bg-firm24 text-white" : "border-gray-300 bg-white"}`}>
                            {isSel && <IconCheck className="h-3.5 w-3.5" />}
                          </span>
                        )}
                        <StoryCard s={s} />
                      </div>
                    );
                  })}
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

      {/* Actiebalk bij selecteren */}
      {selecting && (
        <div className="fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
            <span className="text-sm font-medium text-gray-800 tabular-nums">{selected.size} geselecteerd</span>
            <span className="text-sm text-gray-400">→</span>
            <select value={target} onChange={(e) => setTarget(e.target.value as StoryStatus)} className="input w-52 py-1.5">
              {SELECTABLE.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <button type="button" className="btn" disabled={!selected.size || busy} onClick={bulkMove}>
              {busy ? "Bezig…" : "Verplaatsen"}
            </button>
            <button type="button" className="text-sm text-gray-500 hover:text-gray-800" onClick={() => setSelected(new Set())}>Wissen</button>
          </div>
        </div>
      )}

      {/* Extra dropzones tijdens slepen */}
      <div className={`fixed inset-x-0 bottom-6 z-20 flex justify-center gap-3 transition ${dragId ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        {(["live", "geen_interesse"] as StoryStatus[]).map((k) => {
          const info = statusInfo(k);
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
