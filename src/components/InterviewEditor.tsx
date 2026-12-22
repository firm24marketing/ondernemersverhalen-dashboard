"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { cleanAnswer, interviewFileName, questionCount, questionsFor, splitPasted, type InterviewDocInput, type Lang } from "@/lib/interview";
import type { Brand } from "@/lib/types";
import { saveInterview } from "@/app/(app)/verhalen/actions";
import { IconCheck, IconDoc } from "./icons";

function AutoText({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.style.height = "auto"; el.style.height = `${Math.max(el.scrollHeight, 44)}px`;
  }, [value]);
  return <textarea ref={ref} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} rows={1} className="input resize-none leading-relaxed" />;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function InterviewEditor({ storyId, lang, brand, company, names, initial, tableMissing }: {
  storyId: string; lang: Lang; brand: Brand; company: string; names: string[]; initial: string[]; tableMissing?: boolean;
}) {
  const count = questionCount(brand);
  const [answers, setAnswers] = useState<string[]>(() => Array.from({ length: count }, (_, i) => initial[i] ?? ""));
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(initial.every((a) => !a));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, startSave] = useTransition();
  const [making, setMaking] = useState<"pdf" | "docx" | null>(null);
  const qs = questionsFor(lang, brand);
  const input: InterviewDocInput = { lang, brand, company: company || "[Bedrijfsnaam]", names: names.length ? names : ["[Naam ondernemer]"], answers };

  useEffect(() => { if (!msg?.ok) return; const t = setTimeout(() => setMsg(null), 2500); return () => clearTimeout(t); }, [msg]);

  const set = (i: number, v: string) => { setAnswers((a) => a.map((x, j) => (j === i ? v : x))); setDirty(true); };

  function distribute() {
    const { answers: found, found: n } = splitPasted(paste, lang, brand);
    if (!n) {
      setMsg({ ok: false, text: "Geen genummerde vragen of antwoorden gevonden (1. … 2. … ). Plak het antwoord anders per vraag." });
      return;
    }
    if (answers.some((a) => a.trim()) && !window.confirm("Er staan al antwoorden. Overschrijven met de geplakte tekst?")) return;
    setAnswers(found); setDirty(true); setShowPaste(false); setPaste("");
    setMsg({ ok: true, text: `${n} van ${count} vragen herkend. Controleer de antwoorden en sla op.` });
  }

  function save() {
    startSave(async () => {
      const res = await saveInterview(storyId, answers);
      if (res.ok) { setDirty(false); setMsg({ ok: true, text: "Opgeslagen" }); }
      else setMsg({ ok: false, text: res.error ?? "Opslaan mislukt" });
    });
  }

  async function makePdf() {
    setMaking("pdf");
    try {
      const [{ pdf }, { InterviewDocument, registerInterviewFonts }] = await Promise.all([
        import("@react-pdf/renderer"), import("@/lib/interviewPdf"),
      ]);
      registerInterviewFonts(`${window.location.origin}/fonts`);
      const blob = await pdf(<InterviewDocument input={input} />).toBlob();
      download(blob, interviewFileName(input, "pdf"));
    } catch (e) {
      setMsg({ ok: false, text: `PDF maken mislukt: ${e instanceof Error ? e.message : e}` });
    } finally { setMaking(null); }
  }

  async function makeDocx() {
    setMaking("docx");
    try {
      const { buildInterviewDocx } = await import("@/lib/interviewDocx");
      download(await buildInterviewDocx(input), interviewFileName(input, "docx"));
    } catch (e) {
      setMsg({ ok: false, text: `Word maken mislukt: ${e instanceof Error ? e.message : e}` });
    } finally { setMaking(null); }
  }

  const filled = answers.filter((a) => a.trim()).length;

  return (
    <div className="max-w-4xl space-y-5">
      {tableMissing && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          De tabel <code>interview_answers</code> bestaat nog niet. Draai eerst migratie <code>0008_interview_answers.sql</code> in de SQL Editor van Supabase. Downloaden werkt wel al.
        </div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="mr-auto">
          <div className="section-title">Interview · {lang === "en" ? "Engels" : "Nederlands"}</div>
          <div className="text-xs text-gray-500">{filled} van {count} beantwoord{dirty ? " · niet opgeslagen wijzigingen" : ""}</div>
        </div>
        <button type="button" className="btn-secondary" onClick={() => setShowPaste((v) => !v)}>{showPaste ? "Plakveld verbergen" : "Hele tekst plakken"}</button>
        <button type="button" className="btn-secondary" disabled={!!making} onClick={makeDocx}><IconDoc /> {making === "docx" ? "Bezig…" : "Download (Word)"}</button>
        <button type="button" className="btn-secondary" disabled={!!making} onClick={makePdf}><IconDoc /> {making === "pdf" ? "PDF maken…" : "Download interview (PDF)"}</button>
        <button type="button" className="btn" disabled={saving || !dirty} onClick={save}>{saving ? "Opslaan…" : "Opslaan"}</button>
      </div>

      {msg && (
        <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-rose-50 text-rose-800"}`}>
          {msg.ok && <IconCheck />}{msg.text}
        </div>
      )}

      {showPaste && (
        <div className="card space-y-3 p-4">
          <div>
            <div className="section-title">Hele tekst plakken</div>
            <p className="text-xs text-gray-500">
              Plak de mail of de tekst uit de bijlage: vragen + antwoorden, of alleen genummerde antwoorden (1. … 2. …).
              Aanhef en groet worden weggelaten, afgebroken regels aan elkaar geplakt. De antwoorden zelf blijven letterlijk zoals ze zijn.
            </p>
          </div>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={10} className="input font-mono text-xs" placeholder={brand === "ligo"
            ? `1. ${qs[0]}\nJan Jansen\n\n2. ${qs[1]}\nVoorbeeld BV, wij maken ...\n...`
            : "1. Wat is/zijn de naam/namen ...\nJan Jansen\n\n2. Wat is de naam van de onderneming?\nVoorbeeld BV, www.voorbeeld.nl\n..."} />
          <div className="flex justify-end"><button type="button" className="btn" disabled={!paste.trim()} onClick={distribute}>Verdeel over de vragen</button></div>
        </div>
      )}

      <div className="card divide-y divide-gray-100">
        {qs.map((q, i) => (
          <div key={i} className="space-y-2 p-4">
            <label className="block text-sm font-semibold text-gray-900">{i + 1}. {q}</label>
            <AutoText value={answers[i]} onChange={(v) => set(i, v)} placeholder={brand === "firm24" && i === count - 1 ? "Optioneel. Leeg = “-” in het document" : "Antwoord"} />
            {/[a-zà-ÿ]\.[A-Z]|[^\n.!?:]\n(?!\n)[a-zà-ÿ]/.test(answers[i]) && (
              <button type="button" onClick={() => set(i, cleanAnswer(answers[i]))} className="text-xs text-firm24 hover:underline">
                Afgebroken regels herstellen
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-500">
        Lege regel = nieuwe alinea. Links: <code>[tekst](https://…)</code>, of gewoon een <code>https://</code>- of <code>www.</code>-adres. Vet: <code>**tekst**</code>, cursief: <code>*tekst*</code>.
        Het document gebruikt altijd de officiële vraagtekst.
      </p>
    </div>
  );
}
