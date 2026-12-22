import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Person, Story, StoryEvent, StoryFile } from "@/lib/types";
import { displayName, sortPeople } from "@/lib/data";
import { buildAltText } from "@/lib/strapi";
import { addNote, deleteFile, deleteStory, removePerson, savePerson, updateStory } from "../actions";
import { RichTextEditor } from "@/components/RichTextEditor";
import { InterviewEditor } from "@/components/InterviewEditor";
import { StoryDocxButton } from "@/components/StoryDocxButton";
import { FileUploader } from "@/components/FileUploader";
import { PhotoTool } from "@/components/PhotoTool";
import { StatusSelect } from "@/components/StatusSelect";
import { ConfirmButton, SubmitButton } from "@/components/SubmitButton";
import { initialsOf } from "@/components/StoryCard";
import { IconArrowLeft, IconDoc, IconExternal, IconImage, IconPlus } from "@/components/icons";
import { questionCount } from "@/lib/interview";

const TABS = [
  { key: "overzicht", label: "Overzicht" },
  { key: "interview", label: "Interview" },
  { key: "verhaal", label: "Verhaal" },
  { key: "foto", label: "Foto & bestanden" },
  { key: "historie", label: "Historie" },
];

const KIND_LABEL: Record<StoryFile["kind"], string> = {
  foto_origineel: "Foto (origineel)", foto_definitief: "Foto", interview: "Interview", verhaal: "Verhaal", overig: "Overig",
};

function Field({ label, name, value, type = "text", className = "", placeholder }: {
  label: string; name: string; value: string | null; type?: string; className?: string; placeholder?: string;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={value ?? ""} placeholder={placeholder} className="input" />
    </div>
  );
}

function LinkField({ label, name, value, placeholder }: { label: string; name: string; value: string | null; placeholder: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <div className="relative">
        <input id={name} name={name} type="url" defaultValue={value ?? ""} placeholder={placeholder} className={`input ${value ? "pr-10" : ""}`} />
        {value && (
          <a href={value} target="_blank" title="Openen" className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-firm24">
            <IconExternal />
          </a>
        )}
      </div>
    </div>
  );
}

function Card({ title, children, className = "", action }: { title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between"><h2 className="section-title">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export default async function StoryPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const tab = (await searchParams).tab ?? "overzicht";
  const supabase = await createClient();
  const [{ data: storyRow }, { data: filesData }, { data: eventsData }, interviewRes] = await Promise.all([
    supabase.from("stories").select("*, story_people(*)").eq("id", id).maybeSingle(),
    supabase.from("story_files").select("*").eq("story_id", id).order("created_at", { ascending: false }),
    supabase.from("story_events").select("*").eq("story_id", id).order("created_at", { ascending: false }),
    tab === "interview" || tab === "verhaal"
      ? supabase.from("interview_answers").select("nr, antwoord").eq("story_id", id)
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (!storyRow) notFound();
  const story = storyRow as Story;
  const people = ((story.story_people ?? []) as Person[]).sort(sortPeople);
  const files = (filesData ?? []) as StoryFile[];
  const events = (eventsData ?? []) as StoryEvent[];

  const signed = new Map<string, string>();
  if (files.length) {
    const { data } = await supabase.storage.from("verhalen").createSignedUrls(files.map((f) => f.path), 60 * 60);
    data?.forEach((d) => d.signedUrl && d.path && signed.set(d.path, d.signedUrl));
  }
  const finalPhoto = files.find((f) => f.kind === "foto_definitief");
  const photoUrl = finalPhoto ? signed.get(finalPhoto.path) : undefined;
  const answerRows = interviewRes.data as { nr: number; antwoord: string }[] | null;
  const answers = Array.from({ length: questionCount(story.brand) }, (_, i) => answerRows?.find((r) => r.nr === i + 1)?.antwoord ?? "");
  const update = updateStory.bind(null, id);
  const docUrl = story.story_doc_url ?? story.interview_doc_url;
  const brandTone = story.brand === "ligo" ? "bg-ligo/10 text-ligo" : "bg-firm24/10 text-firm24";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Kop */}
      <div className="space-y-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"><IconArrowLeft /> Pipeline</Link>
        <div className="flex flex-wrap items-center gap-4">
          <span className={`flex h-12 w-12 items-center justify-center rounded-full text-base font-semibold ${brandTone}`}>
            {initialsOf(people[0]?.name ?? displayName(story))}
          </span>
          <div className="mr-auto min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-gray-900">{displayName(story)}</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              {people.length > 0 && <span>{people.map((p) => p.name).join(" & ")}</span>}
              <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${brandTone}`}>{story.brand === "ligo" ? "Ligo" : "Firm24"}</span>
              <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600">{story.language.toUpperCase()}</span>
            </div>
          </div>
          {docUrl && <a href={docUrl} target="_blank" className="btn-secondary"><IconDoc /> Google Doc</a>}
          <StatusSelect key={story.status} storyId={id} value={story.status} />
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-gray-200/60 p-1">
        {TABS.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`} scroll={false}
            className={`rounded-lg px-4 py-1.5 text-sm transition ${tab === t.key ? "bg-white font-medium text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "overzicht" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form action={update} className="space-y-6 lg:col-span-2">
            <Card title="Gegevens">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Bedrijfsnaam" name="company_name" value={story.company_name} />
                <Field label="Website" name="website" value={story.website} type="url" placeholder="https://" />
                <div><label className="label" htmlFor="brand">Merk</label>
                  <select id="brand" name="brand" defaultValue={story.brand} className="input"><option value="firm24">Firm24</option><option value="ligo">Ligo</option></select></div>
                <div><label className="label" htmlFor="language">Taal</label>
                  <select id="language" name="language" defaultValue={story.language} className="input"><option value="nl">Nederlands</option><option value="en">Engels</option></select></div>
                <Field label="Statusnotitie" name="status_note" value={story.status_note} className="sm:col-span-2" placeholder="Bijvoorbeeld: foto nog, wacht op akkoord" />
              </div>
            </Card>

            <Card title="Data">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="1e reactie" name="first_response_at" value={story.first_response_at} type="date" />
                <Field label="Vragenlijst gestuurd" name="questionnaire_sent_at" value={story.questionnaire_sent_at} type="date" />
                <Field label="Publicatiedatum" name="publish_date" value={story.publish_date} type="date" />
              </div>
              <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50">
                <input type="hidden" name="photo_ok_present" value="1" />
                <input type="checkbox" name="photo_ok" defaultChecked={story.photo_ok} className="h-4 w-4 accent-firm24" />
                Foto is in orde
              </label>
            </Card>

            <Card title="Links">
              <div className="grid gap-4 sm:grid-cols-2">
                <LinkField label="Google Doc" name="story_doc_url" value={docUrl} placeholder="https://docs.google.com/…" />
                <LinkField label="Canva" name="canva_url" value={story.canva_url} placeholder="https://www.canva.com/…" />
                <LinkField label="Live verhaal" name="live_url" value={story.live_url} placeholder="https://www.firm24.com/…" />
                <LinkField label="LinkedIn-post" name="linkedin_url" value={story.linkedin_url} placeholder="https://www.linkedin.com/…" />
              </div>
            </Card>

            <Card title="Notities">
              <textarea name="notes" defaultValue={story.notes ?? ""} rows={4} className="input" placeholder="Alles wat je wilt onthouden over dit verhaal" />
            </Card>

            <div className="sticky bottom-4 z-10 flex justify-end">
              <div className="rounded-xl border border-gray-200 bg-white/90 p-1.5 shadow-lg backdrop-blur">
                <SubmitButton>Wijzigingen opslaan</SubmitButton>
              </div>
            </div>
          </form>

          <div className="space-y-6">
            <Card title="Foto" action={<Link href="?tab=foto" className="text-xs font-medium text-firm24 hover:underline">{photoUrl ? "Wijzigen" : "Toevoegen"}</Link>}>
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt={finalPhoto?.alt_text ?? ""} className="aspect-video w-full rounded-lg object-cover" />
              ) : (
                <Link href="?tab=foto" className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-200 text-sm text-gray-400 hover:border-firm24/40 hover:text-firm24">
                  <IconImage className="h-6 w-6" /> Nog geen foto
                </Link>
              )}
            </Card>

            <Card title={people.length > 1 ? "Ondernemers" : "Ondernemer"}>
              <div className="space-y-2">
                {people.map((p) => (
                  <details key={p.id} className="group rounded-lg border border-gray-200 open:bg-gray-50/60">
                    <summary className="flex cursor-pointer list-none items-center gap-2.5 p-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-semibold text-gray-600">{initialsOf(p.name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-800">{p.name}{p.is_primary && people.length > 1 && <span className="ml-1.5 text-[10px] font-normal text-gray-400">contact</span>}</span>
                        <span className="block truncate text-xs text-gray-500">{p.email ?? "geen e-mail"}</span>
                      </span>
                      <span className="text-xs text-gray-400 group-open:hidden">Bewerken</span>
                    </summary>
                    <form action={savePerson.bind(null, id)} className="space-y-2 px-2.5 pb-2.5">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="name" defaultValue={p.name} className="input" placeholder="Naam" />
                      <input name="email" defaultValue={p.email ?? ""} className="input" placeholder="E-mail" />
                      <input name="phone" defaultValue={p.phone ?? ""} className="input" placeholder="Telefoon" />
                      <input name="linkedin" defaultValue={p.linkedin ?? ""} className="input" placeholder="LinkedIn-profiel" />
                      <div className="flex items-center gap-3 text-sm">
                        <select name="gender" defaultValue={p.gender ?? ""} className="input w-40">
                          <option value="">Oprichter (standaard)</option><option value="m">Oprichter</option><option value="v">Oprichtster</option>
                        </select>
                        <label className="flex items-center gap-1.5 text-gray-600"><input type="checkbox" name="is_primary" defaultChecked={p.is_primary} className="accent-firm24" />Contactpersoon</label>
                      </div>
                      <div className="flex items-center gap-3 pt-1">
                        <SubmitButton className="btn-secondary px-3 py-1.5 text-xs">Opslaan</SubmitButton>
                        <button formAction={removePerson.bind(null, id)} className="text-xs text-gray-400 hover:text-rose-600">Verwijderen</button>
                      </div>
                    </form>
                  </details>
                ))}
                <details className="rounded-lg border border-dashed border-gray-300">
                  <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 p-2.5 text-sm text-gray-500 hover:text-firm24"><IconPlus /> Ondernemer toevoegen</summary>
                  <form action={savePerson.bind(null, id)} className="space-y-2 px-2.5 pb-2.5">
                    <input name="name" className="input" placeholder="Naam" required />
                    <input name="email" className="input" placeholder="E-mail" />
                    <SubmitButton className="btn-secondary px-3 py-1.5 text-xs">Toevoegen</SubmitButton>
                  </form>
                </details>
              </div>
            </Card>

            <form action={deleteStory.bind(null, id)} className="px-1 text-right">
              <ConfirmButton className="text-xs text-gray-400 hover:text-rose-600" confirmText="Klik nogmaals om definitief te verwijderen">Verhaal verwijderen</ConfirmButton>
            </form>
          </div>
        </div>
      )}

      {tab === "interview" && (
        <InterviewEditor
          storyId={id}
          lang={story.language}
          brand={story.brand}
          company={story.company_name ?? ""}
          names={people.map((p) => p.name)}
          initial={answers}
          tableMissing={!!interviewRes.error}
        />
      )}

      {tab === "verhaal" && (
        <form action={update} className="max-w-3xl space-y-4">
          <RichTextEditor name="story_markdown" initial={story.story_markdown ?? ""} />
          <div className="flex items-start justify-between gap-3">
            <StoryDocxButton
              lang={story.language}
              brand={story.brand}
              company={story.company_name ?? ""}
              names={people.map((p) => p.name)}
              story={story.story_markdown ?? ""}
              answers={answers}
            />
            <SubmitButton>Verhaal opslaan</SubmitButton>
          </div>
        </form>
      )}

      {tab === "foto" && (
        <div className="space-y-6">
          <PhotoTool storyId={id} companyName={story.company_name ?? ""} altText={buildAltText(story, people)}
            originals={files.filter((f) => f.kind === "foto_origineel" && signed.get(f.path)).map((f) => ({ name: f.name, url: signed.get(f.path)! }))} />
          <Card title="Bestanden" action={
            <div className="flex flex-wrap gap-2">
              <FileUploader storyId={id} kind="interview" label="Interview" accept=".pdf,.doc,.docx" />
              <FileUploader storyId={id} kind="verhaal" label="Verhaal" accept=".pdf,.doc,.docx" />
              <FileUploader storyId={id} kind="overig" label="Overig" />
            </div>}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {files.map((f) => {
                const url = signed.get(f.path);
                const isImg = f.mime?.startsWith("image/");
                return (
                  <div key={f.id} className="overflow-hidden rounded-lg border border-gray-200">
                    {isImg && url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt={f.alt_text ?? ""} className="aspect-video w-full bg-gray-50 object-cover" />
                    ) : (
                      <div className="flex aspect-video items-center justify-center bg-gray-50 text-gray-300"><IconDoc className="h-8 w-8" /></div>
                    )}
                    <div className="space-y-1 p-3 text-xs">
                      <div className="truncate text-sm font-medium text-gray-800">{f.name}</div>
                      <div className="text-gray-500">
                        {KIND_LABEL[f.kind]}{f.size_bytes ? ` · ${(f.size_bytes / 1024).toFixed(0)} kB` : ""}{f.width ? ` · ${f.width}×${f.height}` : ""}
                      </div>
                      {f.alt_text && <div className="truncate text-gray-400" title={f.alt_text}>Alt: {f.alt_text}</div>}
                      <div className="flex items-center gap-3 pt-1.5">
                        {url && <a href={url} download={f.name} target="_blank" className="font-medium text-firm24 hover:underline">Downloaden</a>}
                        <form action={deleteFile.bind(null, id)} className="ml-auto"><input type="hidden" name="id" value={f.id} />
                          <ConfirmButton className="text-gray-400 hover:text-rose-600">Verwijderen</ConfirmButton></form>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {files.length === 0 && <p className="py-6 text-center text-sm text-gray-400">Nog geen bestanden.</p>}
          </Card>
        </div>
      )}

      {tab === "historie" && (
        <div className="max-w-2xl space-y-5">
          <form action={addNote.bind(null, id)} className="card flex gap-2 p-2">
            <input name="message" className="input border-0 shadow-none focus:ring-0" placeholder="Notitie toevoegen, bijvoorbeeld 'gebeld, foto volgt vrijdag'" />
            <SubmitButton>Toevoegen</SubmitButton>
          </form>
          <ol className="relative space-y-4 border-l border-gray-200 pl-6">
            {events.map((e) => (
              <li key={e.id} className="relative">
                <span className={`absolute top-1.5 -left-[29px] h-2.5 w-2.5 rounded-full ring-4 ring-[#f5f6f8] ${e.type === "notitie" ? "bg-firm24-oranje" : e.type === "status" ? "bg-firm24" : "bg-gray-300"}`} />
                <div className="text-xs text-gray-400">
                  {new Date(e.created_at).toLocaleString("nl-NL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  {" · "}{e.type === "notitie" ? "Notitie" : e.type === "status" ? "Status" : "Systeem"}
                </div>
                <div className="text-sm text-gray-800">{e.message}</div>
              </li>
            ))}
            {events.length === 0 && <li className="text-sm text-gray-400">Nog geen historie.</li>}
          </ol>
        </div>
      )}
    </div>
  );
}
