import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CtaVariant, Person, Story, StoryEvent, StoryFile, StoryText } from "@/lib/types";
import { STATUSES, fmtDate, statusInfo } from "@/lib/status";
import { displayName, previousStory, sortPeople } from "@/lib/data";
import { buildAltText, buildStrapiPackage, buildTitle, storyToHtml } from "@/lib/strapi";
import {
  addNote, deleteFile, deleteStory, removePerson, savePerson, saveText, setStatus, updateStory,
} from "../actions";
import { CopyButton } from "@/components/CopyButton";
import { FileUploader } from "@/components/FileUploader";
import { PhotoTool } from "@/components/PhotoTool";

const TABS = [
  { key: "overzicht", label: "Overzicht" },
  { key: "verhaal", label: "Verhaal" },
  { key: "foto", label: "Foto & bestanden" },
  { key: "teksten", label: "Teksten" },
  { key: "strapi", label: "Strapi-pakket" },
  { key: "historie", label: "Historie" },
];

const TEXT_KINDS = [
  { kind: "linkedin", label: "LinkedIn-post" },
  { kind: "instagram", label: "Instagram-story (citaat)" },
  { kind: "mail_3", label: "Mail 3: verhaal ter review" },
  { kind: "mail_datum", label: "Mail: voorstel publicatiedatum" },
  { kind: "mail_5", label: "Mail 5: verhaal live + delen" },
  { kind: "overig", label: "Overige notities / teksten" },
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

  const [{ data: filesData }, { data: textsData }, { data: eventsData }, { data: ctaData }, prev] = await Promise.all([
    supabase.from("story_files").select("*").eq("story_id", id).order("created_at", { ascending: false }),
    supabase.from("story_texts").select("*").eq("story_id", id),
    supabase.from("story_events").select("*").eq("story_id", id).order("created_at", { ascending: false }),
    supabase.from("cta_variants").select("*").eq("brand", story.brand).eq("language", story.language).order("number"),
    previousStory(supabase, story),
  ]);
  const files = (filesData ?? []) as StoryFile[];
  const texts = (textsData ?? []) as StoryText[];
  const events = (eventsData ?? []) as StoryEvent[];
  const ctas = (ctaData ?? []) as CtaVariant[];

  const signed = new Map<string, string>();
  if (files.length) {
    const { data } = await supabase.storage.from("verhalen").createSignedUrls(files.map((f) => f.path), 60 * 60);
    data?.forEach((d) => d.signedUrl && d.path && signed.set(d.path, d.signedUrl));
  }
  const finalPhoto = files.find((f) => f.kind === "foto_definitief");

  // CTA: gekozen variant, anders voorstel = volgende na de variant van het vorige verhaal
  let cta = ctas.find((c) => c.id === story.cta_variant_id) ?? null;
  let ctaSuggested = false;
  if (!cta && ctas.length) {
    const prevNum = ctas.find((c) => c.id === prev?.cta_variant_id)?.number ?? 0;
    cta = ctas.find((c) => c.number > prevNum) ?? ctas[0];
    ctaSuggested = true;
  }
  const prevPeople = ((prev?.story_people ?? []) as Person[]).sort(sortPeople);
  const prevRef = prev ? { title: prev.title || buildTitle(prev, prevPeople), url: prev.live_url } : null;
  const pkg = buildStrapiPackage(story, people, cta?.content ?? null, prevRef);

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
              <Field label="Antwoorden binnen" name="answers_received_at" value={story.answers_received_at} type="date" />
              <Field label="Actie op (maken en sturen)" name="follow_up_at" value={story.follow_up_at} type="date" />
              <Field label="Verhaal gestuurd" name="story_sent_at" value={story.story_sent_at} type="date" />
              <Field label="Akkoord" name="approved_at" value={story.approved_at} type="date" />
              <Field label="Publicatiedatum" name="publish_date" value={story.publish_date} type="date" />
              <Field label="Live sinds" name="live_at" value={story.live_at} type="date" />
              <div className="flex items-end gap-2 pb-2 text-sm">
                <input type="hidden" name="photo_ok_present" value="1" />
                <input id="photo_ok" type="checkbox" name="photo_ok" defaultChecked={story.photo_ok} />
                <label htmlFor="photo_ok">Foto in orde</label>
              </div>
            </div>
            <h3 className="pt-2 text-sm font-medium">Links</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <LinkField label="Interviewdocument" name="interview_doc_url" value={story.interview_doc_url} />
              <LinkField label="Verhaal-doc" name="story_doc_url" value={story.story_doc_url} />
              <LinkField label="Drive-map" name="drive_folder_url" value={story.drive_folder_url} />
              <LinkField label="Notion (oud)" name="notion_url" value={story.notion_url} />
              <LinkField label="Canva" name="canva_url" value={story.canva_url} />
              <LinkField label="CMS (Strapi)" name="cms_url" value={story.cms_url} />
              <Field label="CMS-id" name="cms_id" value={story.cms_id} />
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
        <form action={update} className="grid gap-5 lg:grid-cols-2">
          <div className="card space-y-3 p-4">
            <p className="text-xs text-gray-500">Lege regel tussen alinea&apos;s · <code>## Kop</code> voor een tussenkop · <code>&gt; citaat</code> voor een pull quote · <code>**vet**</code> · <code>[tekst](url)</code></p>
            <textarea name="story_markdown" defaultValue={story.story_markdown ?? ""} rows={30} className="input font-mono text-xs" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="IntroQuote / SummaryQuote (gouden tip)" name="intro_quote" value={story.intro_quote} wide />
            </div>
            <button className="btn">Opslaan</button>
          </div>
          <div className="card prose-sm space-y-3 p-4 text-sm [&_blockquote]:my-3 [&_blockquote]:text-center [&_blockquote]:italic [&_h2]:mt-4 [&_h2]:font-semibold [&_hr]:my-3 [&_p]:my-2 [&_a]:text-firm24 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: storyToHtml(story, people) || "<p class='text-gray-400'>Nog geen verhaal.</p>" }} />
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

      {tab === "teksten" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {TEXT_KINDS.map((t) => {
            const cur = texts.find((x) => x.kind === t.kind);
            return (
              <form key={t.kind} action={saveText.bind(null, id)} className="card space-y-2 p-4">
                <input type="hidden" name="kind" value={t.kind} />
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">{t.label}</h3>
                  {cur?.content && <CopyButton text={cur.content} />}
                </div>
                <textarea name="content" defaultValue={cur?.content ?? ""} rows={8} className="input" />
                <button className="btn-secondary px-2 py-1 text-xs">Opslaan</button>
              </form>
            );
          })}
        </div>
      )}

      {tab === "strapi" && (
        <div className="space-y-4">
          <form action={update} className="card flex flex-wrap items-end gap-3 p-4 text-sm">
            <div className="min-w-72 flex-1"><label className="label">CTA &apos;Tot slot&apos;{ctaSuggested && " (voorstel: volgende in de rij)"}</label>
              <select name="cta_variant_id" defaultValue={cta?.id ?? ""} className="input">
                <option value="">Geen</option>
                {ctas.map((c) => <option key={c.id} value={c.id}>Variant {c.number}: {c.content.slice(0, 70)}…</option>)}
              </select></div>
            <div className="min-w-60 flex-1"><label className="label">Titel (leeg = automatisch)</label><input name="title" defaultValue={story.title ?? ""} className="input" placeholder={buildTitle(story, people)} /></div>
            <div className="w-48"><label className="label">Slug (leeg = automatisch)</label><input name="slug" defaultValue={story.slug ?? ""} className="input" /></div>
            <button className="btn">Opslaan</button>
          </form>
          <div className="text-xs text-gray-500">
            Vorig verhaal voor de CTA en de interne link: {prevRef ? <b>{prevRef.title}</b> : "geen (vul eerst een publicatiedatum in)"}
            {prevRef?.url && <> · <a href={prevRef.url} target="_blank" className="text-firm24 hover:underline">{prevRef.url}</a></>}
          </div>
          <div className="card divide-y">
            {([
              ["Title", pkg.title], ["Slug", pkg.slug], ["MetaTitle", pkg.metaTitle], ["MetaDescription", pkg.metaDescription],
              ["IntroQuote / SummaryQuote", pkg.introQuote], ["PublishedAt", pkg.publishedAt ? fmtDate(pkg.publishedAt) : ""],
              ["Bestandsnaam foto", pkg.imageName], ["Alt-tekst foto", pkg.altText],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex items-start gap-3 p-3 text-sm">
                <div className="w-48 shrink-0 text-xs font-medium text-gray-500">{label}</div>
                <div className="min-w-0 flex-1 break-words">{value || <span className="text-rose-600">ontbreekt</span>}</div>
                {value && <CopyButton text={value} />}
              </div>
            ))}
            <div className="space-y-2 p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-gray-500">Content (HTML)</div>
                {pkg.content && <CopyButton text={pkg.content} label="Kopieer HTML" />}
              </div>
              <pre className="max-h-96 overflow-auto rounded bg-gray-50 p-3 text-xs whitespace-pre-wrap">{pkg.content || "Nog geen verhaal."}</pre>
            </div>
          </div>
          <p className="text-xs text-gray-500">IndexPage en CanonicalUrl aan · opslaan als draft, nooit publiceren · link naar het vorige verhaal pas op de publicatiedag toevoegen.</p>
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
