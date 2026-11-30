import { createClient } from "@/lib/supabase/server";
import type { CtaVariant } from "@/lib/types";
import { deleteCta, saveCta } from "../verhalen/actions";

export default async function CtaPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("cta_variants").select("*").order("brand").order("language").order("number");
  const ctas = (data ?? []) as CtaVariant[];
  const groups = [
    { brand: "firm24", language: "nl", label: "Firm24 · NL" },
    { brand: "firm24", language: "en", label: "Firm24 · EN" },
    { brand: "ligo", language: "nl", label: "Ligo · NL" },
    { brand: "ligo", language: "en", label: "Ligo · EN" },
  ] as const;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">CTA &apos;Tot slot&apos;</h1>
        <p className="text-sm text-gray-500">Varianten worden op volgorde gebruikt; na de laatste begint het weer bij 1. Gebruik <code>[naam ondernemer(s)] van [bedrijfsnaam]</code> waar het vorige verhaal moet komen.</p>
      </div>
      {groups.map((g) => {
        const list = ctas.filter((c) => c.brand === g.brand && c.language === g.language);
        const next = (list.at(-1)?.number ?? 0) + 1;
        return (
          <section key={g.label} className="space-y-2">
            <h2 className="font-medium">{g.label}</h2>
            {list.map((c) => (
              <form key={c.id} action={saveCta} className="card flex items-start gap-2 p-3">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="brand" value={c.brand} />
                <input type="hidden" name="language" value={c.language} />
                <input name="number" type="number" defaultValue={c.number} className="input w-16" />
                <textarea name="content" defaultValue={c.content} rows={3} className="input flex-1" />
                <div className="flex flex-col gap-1">
                  <button className="btn-secondary px-2 py-1 text-xs">Opslaan</button>
                  <button formAction={deleteCta} className="text-xs text-rose-600 hover:underline">Verwijderen</button>
                </div>
              </form>
            ))}
            <form action={saveCta} className="flex items-start gap-2 rounded-lg border border-dashed border-gray-300 p-3">
              <input type="hidden" name="brand" value={g.brand} />
              <input type="hidden" name="language" value={g.language} />
              <input name="number" type="number" defaultValue={next} className="input w-16" />
              <textarea name="content" rows={2} placeholder="Nieuwe variant" className="input flex-1" />
              <button className="btn-secondary px-2 py-1 text-xs">Toevoegen</button>
            </form>
          </section>
        );
      })}
    </div>
  );
}
