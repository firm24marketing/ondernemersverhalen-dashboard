import { createStory } from "../actions";
import { getBrandFilter } from "@/lib/brand";
import { STATUSES } from "@/lib/status";

export default async function NewStoryPage() {
  const merk = await getBrandFilter();
  return (
    <form action={createStory} className="card max-w-xl space-y-4 p-5">
      <h1 className="text-lg font-semibold">Nieuw verhaal</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className="label">Merk</label>
          <select name="brand" defaultValue={merk === "ligo" ? "ligo" : "firm24"} className="input">
            <option value="firm24">Firm24</option><option value="ligo">Ligo</option></select></div>
        <div><label className="label">Taal</label>
          <select name="language" className="input"><option value="nl">NL</option><option value="en">EN</option></select></div>
        <div><label className="label">Status</label>
          <select name="status" className="input">{STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Naam ondernemer</label><input name="name" required className="input" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" className="input" /></div>
        <div><label className="label">Aanspreekvorm (alt-tekst)</label>
          <select name="gender" className="input"><option value="">Onbekend</option><option value="m">Oprichter</option><option value="v">Oprichtster</option></select></div>
        <div><label className="label">Datum 1e reactie</label><input name="first_response_at" type="date" className="input" /></div>
        <div className="sm:col-span-2"><label className="label">Bedrijfsnaam (mag later)</label><input name="company_name" className="input" /></div>
      </div>
      <button className="btn">Aanmaken</button>
    </form>
  );
}
