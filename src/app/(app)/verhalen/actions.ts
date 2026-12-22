"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { Brand, StoryStatus } from "@/lib/types";
import { questionCount } from "@/lib/interview";
import { STATUSES } from "@/lib/status";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  if (v === null) return undefined;
  const s = String(v).trim();
  return s === "" ? null : s;
};

const refresh = (id?: string) => {
  revalidatePath("/", "layout");
  if (id) revalidatePath(`/verhalen/${id}`);
};

async function log(storyId: string, type: string, message: string) {
  const { supabase, user } = await requireUser();
  await supabase.from("story_events").insert({ story_id: storyId, type, message, created_by: user.id });
}

export async function createStory(form: FormData) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("stories").insert({
    brand: str(form, "brand") ?? "firm24",
    language: str(form, "language") ?? "nl",
    status: (str(form, "status") ?? "aangemeld") as StoryStatus,
    company_name: str(form, "company_name"),
    first_response_at: str(form, "first_response_at") ?? new Date().toISOString().slice(0, 10),
  }).select("id").single();
  if (error || !data) throw new Error(error?.message ?? "Aanmaken mislukt");
  const name = str(form, "name");
  if (name) {
    await supabase.from("story_people").insert({
      story_id: data.id, name, email: str(form, "email"), gender: str(form, "gender"), is_primary: true,
    });
  }
  await log(data.id, "systeem", "Verhaal aangemaakt");
  refresh();
  redirect(`/verhalen/${data.id}`);
}

const STORY_FIELDS = [
  "brand", "language", "status_note", "company_name", "website", "slug",
  "first_response_at", "questionnaire_sent_at", "answers_received_at", "follow_up_at", "story_sent_at",
  "approved_at", "publish_date", "live_at",
  "interview_doc_url", "story_doc_url", "drive_folder_url", "notion_url", "canva_url", "cms_id", "cms_url", "live_url", "linkedin_url",
  "title", "meta_title", "meta_description", "intro_quote", "story_markdown", "cta_variant_id", "notes",
] as const;

export async function updateStory(id: string, form: FormData) {
  const { supabase } = await requireUser();
  const patch: Record<string, unknown> = {};
  for (const k of STORY_FIELDS) {
    const v = str(form, k);
    if (v !== undefined) patch[k] = v;
  }
  if (form.has("photo_ok_present")) patch.photo_ok = form.get("photo_ok") === "on";
  const { error } = await supabase.from("stories").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  refresh(id);
}

async function applyStatus(id: string, status: StoryStatus) {
  const { supabase } = await requireUser();
  if (!STATUSES.some((s) => s.key === status)) throw new Error("Onbekende status");
  const today = new Date().toISOString().slice(0, 10);
  const patch: Record<string, unknown> = { status };
  // datums automatisch invullen bij bepaalde stappen (alleen als ze nog leeg zijn)
  const autoDate: Partial<Record<StoryStatus, string>> = {
    vragenlijst_gestuurd: "questionnaire_sent_at",
    antwoorden_ontvangen: "answers_received_at",
    bij_ondernemer: "story_sent_at",
    akkoord: "approved_at",
    live: "live_at",
  };
  const field = autoDate[status];
  if (field) {
    const { data: cur } = await supabase.from("stories").select(field).eq("id", id).single();
    if (cur && !(cur as unknown as Record<string, unknown>)[field]) patch[field] = today;
  }
  const { error } = await supabase.from("stories").update(patch).eq("id", id);
  if (error) throw new Error(`Status opslaan mislukt: ${error.message}`);
}

export async function setStatus(id: string, form: FormData) {
  await applyStatus(id, String(form.get("status")) as StoryStatus);
  refresh(id);
}

/** Voor slepen in de pipeline. Geeft een foutmelding terug in plaats van te gooien. */
export async function moveStory(id: string, status: StoryStatus): Promise<{ ok: boolean; error?: string }> {
  try {
    await applyStatus(id, status);
    refresh(id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Opslaan mislukt" };
  }
}

export async function setPublishDate(form: FormData) {
  const { supabase } = await requireUser();
  const id = String(form.get("id"));
  const date = str(form, "publish_date");
  const { data: cur } = await supabase.from("stories").select("status").eq("id", id).single();
  const patch: Record<string, unknown> = { publish_date: date };
  if (date && cur && ["akkoord", "aanpassingen", "bij_ondernemer", "verhaal_check"].includes(cur.status)) {
    patch.status = "ingepland";
  }
  await supabase.from("stories").update(patch).eq("id", id);
  await log(id, "systeem", date ? `Publicatiedatum: ${date}` : "Publicatiedatum verwijderd");
  refresh(id);
}

export async function deleteStory(id: string) {
  const { supabase } = await requireUser();
  const { data: files } = await supabase.from("story_files").select("path").eq("story_id", id);
  if (files?.length) await supabase.storage.from("verhalen").remove(files.map((f) => f.path));
  await supabase.from("stories").delete().eq("id", id);
  refresh();
  redirect("/");
}

// ---------- Ondernemers ----------
export async function savePerson(storyId: string, form: FormData) {
  const { supabase } = await requireUser();
  const id = str(form, "id");
  const row = {
    story_id: storyId,
    name: str(form, "name") ?? "",
    email: str(form, "email"),
    phone: str(form, "phone"),
    gender: str(form, "gender"),
    linkedin: str(form, "linkedin"),
    is_primary: form.get("is_primary") === "on",
  };
  if (!row.name) return;
  if (id) await supabase.from("story_people").update(row).eq("id", id);
  else await supabase.from("story_people").insert(row);
  refresh(storyId);
}

export async function removePerson(storyId: string, form: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("story_people").delete().eq("id", String(form.get("id")));
  refresh(storyId);
}

// ---------- Teksten ----------
export async function saveText(storyId: string, form: FormData) {
  const { supabase } = await requireUser();
  const kind = String(form.get("kind"));
  await supabase.from("story_texts").upsert(
    { story_id: storyId, kind, label: str(form, "label"), content: String(form.get("content") ?? "") },
    { onConflict: "story_id,kind" },
  );
  refresh(storyId);
}

// ---------- Notities ----------
export async function addNote(storyId: string, form: FormData) {
  const msg = str(form, "message");
  if (!msg) return;
  await log(storyId, "notitie", msg);
  refresh(storyId);
}

// ---------- Bestanden ----------
export async function registerFile(input: {
  storyId: string; kind: string; path: string; name: string; mime: string; size: number;
  width?: number; height?: number; altText?: string;
}) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("story_files").insert({
    story_id: input.storyId, kind: input.kind, path: input.path, name: input.name, mime: input.mime,
    size_bytes: input.size, width: input.width ?? null, height: input.height ?? null, alt_text: input.altText ?? null,
  });
  if (error) throw new Error(error.message);
  if (input.kind === "foto_definitief") {
    await supabase.from("stories").update({ photo_ok: true }).eq("id", input.storyId);
    await log(input.storyId, "systeem", `Definitieve foto opgeslagen (${input.name})`);
  }
  refresh(input.storyId);
}

export async function deleteFile(storyId: string, form: FormData) {
  const { supabase } = await requireUser();
  const id = String(form.get("id"));
  const { data } = await supabase.from("story_files").select("path").eq("id", id).single();
  if (data) await supabase.storage.from("verhalen").remove([data.path]);
  await supabase.from("story_files").delete().eq("id", id);
  refresh(storyId);
}

/** Meerdere verhalen tegelijk naar een status (bulk vanuit de pipeline). */
export async function moveStories(ids: string[], status: StoryStatus): Promise<{ ok: boolean; count?: number; error?: string }> {
  try {
    const { supabase } = await requireUser();
    if (!STATUSES.some((s) => s.key === status)) throw new Error("Onbekende status");
    if (!ids.length) return { ok: true, count: 0 };
    let count = 0;
    for (let i = 0; i < ids.length; i += 200) {
      const { error, count: c } = await supabase.from("stories")
        .update({ status }, { count: "exact" }).in("id", ids.slice(i, i + 200));
      if (error) throw new Error(error.message);
      count += c ?? 0;
    }
    revalidatePath("/", "layout");
    return { ok: true, count };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Verplaatsen mislukt" };
  }
}

/** Interview-antwoorden opslaan in interview_answers; het merk van het verhaal bepaalt het aantal (Firm24 16, Ligo 17). */
export async function saveInterview(storyId: string, answers: string[]): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase } = await requireUser();
    const { data: story, error: storyError } = await supabase.from("stories").select("brand").eq("id", storyId).single();
    if (storyError) throw new Error(storyError.message);
    const count = questionCount(story.brand as Brand);
    const rows = Array.from({ length: count }, (_, i) => ({ story_id: storyId, nr: i + 1, antwoord: (answers[i] ?? "").trim() }));
    const { error } = await supabase.from("interview_answers").upsert(rows, { onConflict: "story_id,nr" });
    if (error) throw new Error(error.message);
    const filled = rows.filter((r) => r.antwoord).length;
    await supabase.from("story_events").insert({ story_id: storyId, type: "systeem", message: `Interview opgeslagen (${filled} van ${count} antwoorden ingevuld)` });
    revalidatePath(`/verhalen/${storyId}`);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Opslaan mislukt";
    return { ok: false, error: /interview_answers/.test(msg) && /does not exist|schema cache/.test(msg) ? "De tabel interview_answers bestaat nog niet. Draai eerst migratie 0008 in Supabase." : msg };
  }
}
