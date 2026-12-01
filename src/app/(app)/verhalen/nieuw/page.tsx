import Link from "next/link";
import { createStory } from "../actions";
import { getBrandFilter } from "@/lib/brand";
import { SELECTABLE } from "@/lib/status";
import { SubmitButton } from "@/components/SubmitButton";
import { IconArrowLeft } from "@/components/icons";

export default async function NewStoryPage() {
  const merk = await getBrandFilter();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"><IconArrowLeft /> Pipeline</Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Nieuw verhaal</h1>
        <p className="text-sm text-gray-500">De rest (links, foto, verhaaltekst) vul je daarna in op de verhaalpagina.</p>
      </div>
      <form action={createStory} className="card space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="name">Naam ondernemer</label><input id="name" name="name" required className="input" autoFocus /></div>
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="company_name">Bedrijfsnaam <span className="font-normal text-gray-400">(mag later)</span></label><input id="company_name" name="company_name" className="input" /></div>
        </div>
        <div className="grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-4">
          <div><label className="label">Merk</label>
            <select name="brand" defaultValue={merk === "ligo" ? "ligo" : "firm24"} className="input"><option value="firm24">Firm24</option><option value="ligo">Ligo</option></select></div>
          <div><label className="label">Taal</label>
            <select name="language" className="input"><option value="nl">Nederlands</option><option value="en">Engels</option></select></div>
          <div><label className="label">Status</label>
            <select name="status" className="input">{SELECTABLE.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></div>
          <div><label className="label">1e reactie</label><input name="first_response_at" type="date" className="input" /></div>
        </div>
        <div className="flex justify-end"><SubmitButton pendingText="Aanmaken…">Verhaal aanmaken</SubmitButton></div>
      </form>
    </div>
  );
}
