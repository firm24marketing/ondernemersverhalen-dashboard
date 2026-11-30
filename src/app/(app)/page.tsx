import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBrandFilter } from "@/lib/brand";
import { countByStatus, listStories } from "@/lib/data";
import { PIPELINE } from "@/lib/status";
import { PipelineBoard } from "@/components/PipelineBoard";
import { IconPlus, IconSearch } from "@/components/icons";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q, sort } = await searchParams;
  const order = sort === "oud" ? "oud" : "nieuw";
  const supabase = await createClient();
  const merk = await getBrandFilter();
  const [stories, live] = await Promise.all([
    listStories(supabase, merk, { q, statuses: PIPELINE, withActivity: true }),
    countByStatus(supabase, merk, "live"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const actions = stories.filter((s) => s.follow_up_at && s.follow_up_at <= today).length;
  const noPhoto = stories.filter((s) => !s.photo_ok && !["aangemeld", "vragenlijst_gestuurd"].includes(s.status)).length;
  const stats = [
    { label: "In behandeling", value: stories.length, tone: "text-gray-900" },
    { label: "Ingepland", value: stories.filter((s) => s.status === "ingepland").length, tone: "text-blue-700" },
    { label: "Live in totaal", value: live, tone: "text-green-700" },
    { label: "Foto nog nodig", value: noPhoto, tone: noPhoto ? "text-rose-700" : "text-gray-900" },
    ...(actions ? [{ label: "Actie vandaag of eerder", value: actions, tone: "text-rose-700" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Pipeline</h1>
          <p className="text-sm text-gray-500">Sleep een kaart naar een andere fase om de status te wijzigen.</p>
        </div>
        <form className="relative w-72">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input name="q" defaultValue={q} placeholder="Zoek bedrijf, naam of e-mail" className="input pl-9" />
        </form>
        <Link href="/verhalen/nieuw" className="btn"><IconPlus /> Nieuw verhaal</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((st) => (
          <div key={st.label} className="card px-4 py-3">
            <div className={`text-2xl font-semibold tabular-nums ${st.tone}`}>{st.value}</div>
            <div className="text-xs text-gray-500">{st.label}</div>
          </div>
        ))}
      </div>

      {q && <p className="text-sm text-gray-500">{stories.length} resultaten voor &ldquo;{q}&rdquo; · <Link href="/" className="text-firm24 hover:underline">wissen</Link></p>}

      <div className="flex items-center gap-2 text-sm">
        <span className="text-gray-500">Sorteren op laatste activiteit:</span>
        <div className="inline-flex rounded-lg bg-gray-200/60 p-0.5">
          {[{ k: "nieuw", l: "Recentste eerst" }, { k: "oud", l: "Oudste eerst" }].map((o) => (
            <Link key={o.k} href={`/?sort=${o.k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-md px-3 py-1 ${order === o.k ? "bg-white font-medium shadow-sm" : "text-gray-600 hover:text-gray-900"}`}>{o.l}</Link>
          ))}
        </div>
        <span className="ml-2 flex items-center gap-3 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> 30+ dagen stil</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> 60+ dagen stil</span>
        </span>
      </div>

      <PipelineBoard stories={stories} order={order} />
    </div>
  );
}
