import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { countByStatus, listStories } from "@/lib/data";
import { PIPELINE, statusInfo } from "@/lib/status";
import { StoryCard } from "@/components/StoryCard";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const merk = await getBrandFilter();
  const [stories, live] = await Promise.all([
    listStories(supabase, merk, { q, statuses: PIPELINE }),
    countByStatus(supabase, merk, "live"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const actions = stories.filter((s) => s.follow_up_at && s.follow_up_at <= today && PIPELINE.includes(s.status));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-semibold">Pipeline</h1>
        <form className="w-64"><input name="q" defaultValue={q} placeholder="Zoek bedrijf, naam of e-mail" className="input" /></form>
        <Link href="/verhalen/nieuw" className="btn">+ Nieuw verhaal</Link>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <div className="card px-4 py-2"><b>{stories.filter((s) => PIPELINE.includes(s.status)).length}</b> in behandeling</div>
        <div className="card px-4 py-2"><b>{stories.filter((s) => s.status === "ingepland").length}</b> ingepland</div>
        <div className="card px-4 py-2"><b>{live}</b> live</div>
        {actions.length > 0 && <div className="card border-rose-200 bg-rose-50 px-4 py-2 text-rose-800"><b>{actions.length}</b> met actiedatum vandaag of eerder</div>}
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4">
        {PIPELINE.map((key) => {
          const col = stories.filter((s) => s.status === key);
          const info = statusInfo(key);
          return (
            <section key={key} className="w-64 shrink-0 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${info.color}`}>{info.label}</span>
                <span className="text-xs text-gray-400">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((s) => <StoryCard key={s.id} s={s} />)}
                {col.length === 0 && <div className="rounded-lg border border-dashed border-gray-200 p-3 text-center text-xs text-gray-400">Leeg</div>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
