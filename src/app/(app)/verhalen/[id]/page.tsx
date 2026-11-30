import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Person, Story, StoryEvent, StoryFile } from "@/lib/types";
import { STATUSES, statusInfo } from "@/lib/status";
import { displayName, sortPeople } from "@/lib/data";
import { buildAltText } from "@/lib/strapi";
import {
  addNote, deleteFile, deleteStory, removePerson, savePerson, setStatus, updateStory,
} from "../actions";
import { RichTextEditor } from "@/components/RichTextEditor";
import { FileUploader } from "@/components/FileUploader";
import { PhotoTool } from "@/components/PhotoTool";

const TABS = [
  { key: "overzicht", label: "Overzicht" },
  { key: "verhaal", label: "Verhaal" },
  { key: "foto", label: "Foto & bestanden" },
  { key: "historie", label: "Historie" },
];


function Field({ label, name, value, type = "text", wide }: { label: string; name: string; value: string | null; type?: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label">{label}</label>
      <input name={name} type={type} defaultValue={value ?? ""} className="input" />
    </div>
  );
}

function LinkField({ label, name, value }: { label: string; name: string; value: string | null }) {
  return (
    <div>
      <label className="label flex justify-between">{label}{value && <a href={value} target="_blank" className="text-firm24 hover:underline">open ↗</a>}</label>
      <input name={name} type="url" defaultValue={value ?? ""} className="input" />
    </div>
  );
}

export default async function StoryPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const tab = (await searchParams).tab ?? "overzicht";
  const supabase = await createClient();
  const { data: storyRow } = await supabase.from("stories").select("*, story_people(*)").eq("id", id).maybeSingle();
  if (!storyRow) notFound();
  const story = storyRow as Story;
  const people = ((story.story_people ?? []) as Person[]).sort(sortPeople);

  const [{ data: filesData }, { data: eventsData }] = await Promise.all([
    supabase.from("story_files").select("*").eq("story_id", id).order("created_at", { ascending: false }),
    supabase.from("story_events").select("*").eq("story_id", id).order("created_at", { ascending: false }),
  ]);
  const files = (filesData ?? []) as StoryFile[];
  const events = (eventsData ?? []) as StoryEvent[];

  const signed = new Map<string, string>();
  if (files.length) {
    const { data } = await supabase.storage.from("verhalen").createSignedUrls(files.map((f) => f.path), 60 * 60);
    data?.forEach((d) => d.signedUrl && d.path && signed.set(d.path, d.signedUrl));
  }
  const finalPhoto = files.find((f) => f.kind === "foto_definitief");

  const update = updateStory.bind(null, id);
  const info = statusInfo(story.status);

  return (
    <div className="max-w-5xl space-y-5">
      <div className="space-y-2">
        <Link href="/" className="text-xs text-gray-500 hover:text-gray-800">← Pipeline</Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`h-2.5 w-2.5 rounded-full ${story.brand === "ligo" ? "bg-ligo" : "bg-firm24"}`} />
          <h1 className="text-xl font-semibold">{displayName(story)}</h1>
          <span className="text-sm text-gray-500">{people.map((p) => p.name).join(" & ")}</span>
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${info.color}`}>{info.label}</span>
          <form action={setStatus.bind(null, id)} className="ml-auto flex gap-2">
            <select name="status" defaultValue={story.status} className="input w-48">
              {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <button className="btn-secondary">Status wijzigen</button>
          </form>
        </div>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        {TABS.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === t.key ? "border-firm24 font-medium text-firm24" : "border-transparent text-gray-600 hover:text-gray-900"}`}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "overzicht" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <form action={update} className="card space-y-4 p-4 lg:col-span-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Merk</label>
                <select name="brand" defaultValue={story.brand} className="input"><option value="firm24">Firm24</option><option value="ligo">Ligo</option></select></div>
              <div><label className="label">Taal</label>
                <select name="language" defaultValue={story.language} className="input"><option value="nl">NL</option><option value="en">EN</option></select></div>
              <Field label="Bedrijfsnaam" name="company_name" value={story.company_name} />
              <Field label="Website" name="website" value={story.website} type="url" />
              <Field label="Statusnotitie (bv. 'foto nog')" name="status_note" value={story.status_note} wide />
            </div>
            <h3 className="pt-2 text-sm font-medium">Data</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="1e reactie" name="first_response_at" value={story.first_response_at} type="date" />
              <Field label="Vragenlijst gestuurd" name="questionnaire_sent_at" value={story.questionnaire_sent_at} type="date" />
              <Field label="Publicatiedatum" name="publish_date" value={story.publish_date} type="date" />
              <div className="flex items-end gap-2 pb-2 text-sm">
                <input type="hidden" name="photo_ok_present" value="1" />
                <input id="photo_ok" type="checkbox" name="photo_ok" defaultChecked={story.photo_ok} />
                <label htmlFor="photo_ok">Foto in orde</label>
              </div>
            </div>
            <h3 className="pt-2 text-sm font-medium">Links</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <LinkField label="Google Doc" name="story_doc_url" value={story.story_doc_url ?? story.interview_doc_url} />
              <LinkField label="Canva" name="canva_url" value={story.canva_url} />
              <LinkField label="Live verhaal" name="live_url" value={story.live_url} />
              <LinkField label="LinkedIn-post" name="linkedin_url" value={story.linkedin_url} />
            </div>
            <div><label className="label">Notities</label><textarea name="notes" defaultValue={story.notes ?? ""} rows={4} className="input" /></div>
            <button className="btn">Opslaan</button>
          </form>

          <div className="space-y-4">
            <div className="card space-y-3 p-4">
              <h3 className="font-medium">Ondernemer(s)</h3>
              {people.map((p) => (
                <form key={p.id} action={savePerson.bind(null, id)} className="space-y-2 border-b border-gray-100 pb-3">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="name" defaultValue={p.name} className="input" placeholder="Naam" />
                  <input name="email" defaultValue={p.email ?? ""} className="input" placeholder="E-mail" />
                  <input name="phone" defaultValue={p.phone ?? ""} className="input" placeholder="Telefoon" />
                  <input name="linkedin" defaultValue={p.linkedin ?? ""} className="input" placeholder="LinkedIn-profiel (om te taggen)" />
                  <div className="flex items-center gap-3 text-sm">
                    <select name="gender" defaultValue={p.gender ?? ""} className="input w-36">
                      <option value="">Onbekend</option><option value="m">Oprichter</option><option value="v">Oprichtster</option>
                    </select>
                    <label className="flex items-center gap-1"><input type="checkbox" name="is_primary" defaultChecked={p.is_primary} />Contact</label>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-secondary px-2 py-1 text-xs">Opslaan</button>
                    <button formAction={removePerson.bind(null, id)} className="text-xs text-rose-600 hover:underline">Verwijderen</button>
                  </div>
                </form>
              ))}
              <form action={savePerson.bind(null, id)} className="space-y-2">
                <input name="name" className="input" placeholder="Naam extra ondernemer" />
                <input name="email" className="input" placeholder="E-mail" />
                <button className="btn-secondary px-2 py-1 text-xs">+ Toevoegen</button>
              </form>
            </div>
            {finalPhoto && signed.get(finalPhoto.path) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={signed.get(finalPhoto.path)} alt={finalPhoto.alt_text ?? ""} className="card w-full" />
            )}
            <form action={deleteStory.bind(null, id)}>
              <button className="text-xs text-rose-600 hover:underline">Verhaal definitief verwijderen</button>
            </form>
          </div>
        </div>
      )}

      {tab === "verhaal" && (
        <form action={update} className="max-w-3xl space-y-3">
          <RichTextEditor name="story_markdown" initial={story.story_markdown ?? ""} />
          <button className="btn">Opslaan</button>
        </form>
      )}

      {tab === "foto" && (
        <div className="space-y-5">
          <PhotoTool storyId={id} companyName={story.company_name ?? ""} altText={buildAltText(story, people)}
            originals={files.filter((f) => f.kind === "foto_origineel" && signed.get(f.path)).map((f) => ({ name: f.name, url: signed.get(f.path)! }))} />
          <div className="card space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto font-medium">Bestanden</h3>
              <FileUploader storyId={id} kind="interview" label="Interview (PDF/Word)" accept=".pdf,.doc,.docx" />
              <FileUploader storyId={id} kind="verhaal" label="Verhaal" accept=".pdf,.doc,.docx" />
              <FileUploader storyId={id} kind="overig" label="Overig" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {files.map((f) => {
                const url = signed.get(f.path);
                const isImg = f.mime?.startsWith("image/");
                return (
                  <div key={f.id} className="rounded-md border border-gray-200 p-2 text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {isImg && url && <img src={url} alt="" className="mb-2 aspect-video w-full rounded object-cover" />}
                    <div className="truncate font-medium">{f.name}</div>
                    <div className="text-gray-500">
                      {{ foto_origineel: "Foto origineel", foto_definitief: "Foto definitief", interview: "Interview", verhaal: "Verhaal", overig: "Overig" }[f.kind]}
                      {f.size_bytes ? ` · ${(f.size_bytes / 1024).toFixed(0)} kB` : ""}{f.width ? ` · ${f.width}×${f.height}` : ""}
                    </div>
                    {f.alt_text && <div className="mt-1 text-gray-500">Alt: {f.alt_text}</div>}
                    <div className="mt-2 flex gap-3">
                      {url && <a href={url} download={f.name} target="_blank" className="text-firm24 hover:underline">Downloaden</a>}
                      <form action={deleteFile.bind(null, id)}><input type="hidden" name="id" value={f.id} />
                        <button className="text-rose-600 hover:underline">Verwijderen</button></form>
                    </div>
                  </div>
                );
              })}
              {files.length === 0 && <p className="text-sm text-gray-400">Nog geen bestanden.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "historie" && (
        <div className="max-w-2xl space-y-4">
          <form action={addNote.bind(null, id)} className="card flex gap-2 p-3">
            <input name="message" className="input" placeholder="Notitie toevoegen (bv. 'gebeld, foto volgt vrijdag')" />
            <button className="btn">Toevoegen</button>
          </form>
          <ol className="space-y-2">
            {events.map((e) => (
              <li key={e.id} className="card p-3 text-sm">
                <div className="text-xs text-gray-500">{new Date(e.created_at).toLocaleString("nl-NL")} · {e.type}</div>
                <div>{e.message}</div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
