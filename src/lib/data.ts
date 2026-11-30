import type { SupabaseClient } from "@supabase/supabase-js";
import type { BrandFilter } from "./brand";
import type { Person, Story } from "./types";

/** Velden die overzichten nodig hebben (geen verhaaltekst, interview of oude Sheet-rij). */
export const LIST_COLUMNS =
  "id, brand, language, status, status_note, company_name, first_response_at, questionnaire_sent_at, answers_received_at, story_sent_at, follow_up_at, approved_at, publish_date, photo_ok, cms_id, live_url, linkedin_url, updated_at, story_people(id, name, email, is_primary, position)";

export async function listStories(
  supabase: SupabaseClient, merk: BrandFilter,
  opts: { q?: string; statuses?: string[]; publishedFrom?: string; withActivity?: boolean } = {},
) {
  let query = supabase.from("stories").select(LIST_COLUMNS).order("updated_at", { ascending: false });
  if (merk !== "alle") query = query.eq("brand", merk);
  if (opts.statuses) query = query.in("status", opts.statuses);
  if (opts.publishedFrom) query = query.gte("publish_date", opts.publishedFrom);
  const { data, error } = await query.limit(2000);
  if (error) throw new Error(error.message);
  let stories = (data ?? []) as unknown as Story[];
  if (opts.q) {
    const needle = opts.q.toLowerCase();
    stories = stories.filter((s) =>
      [s.company_name, ...(s.story_people ?? []).flatMap((p) => [p.name, p.email])]
        .some((v) => v?.toLowerCase().includes(needle)));
  }
  for (const s of stories) s.story_people?.sort(sortPeople);
  if (opts.withActivity && stories.length) await addLastActivity(supabase, stories);
  return stories;
}

/**
 * Laatste activiteit per verhaal: de jongste van de fase-datums en van statuswijzigingen/notities
 * in de historie. Systeemregels (zoals de overzetting uit de Sheet) tellen niet mee.
 */
async function addLastActivity(supabase: SupabaseClient, stories: Story[]) {
  const latest = new Map<string, string>();
  const ids = stories.map((s) => s.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase.from("story_events").select("story_id, created_at")
      .in("story_id", ids.slice(i, i + 200)).in("type", ["status", "notitie"]);
    for (const e of data ?? []) {
      const d = (e.created_at as string).slice(0, 10);
      if (!latest.has(e.story_id) || latest.get(e.story_id)! < d) latest.set(e.story_id, d);
    }
  }
  for (const s of stories) {
    const dates = [s.first_response_at, s.questionnaire_sent_at, s.answers_received_at, s.story_sent_at, s.approved_at, latest.get(s.id)]
      .filter(Boolean) as string[];
    s.last_activity = dates.length ? dates.sort().at(-1)! : null;
  }
}

export async function countByStatus(supabase: SupabaseClient, merk: BrandFilter, status: string) {
  let q = supabase.from("stories").select("id", { count: "exact", head: true }).eq("status", status);
  if (merk !== "alle") q = q.eq("brand", merk);
  const { count } = await q;
  return count ?? 0;
}

export const sortPeople = (a: Person, b: Person) =>
  Number(b.is_primary) - Number(a.is_primary) || a.position - b.position || a.name.localeCompare(b.name);

export function displayName(s: Story) {
  const names = (s.story_people ?? []).map((p) => p.name).join(" & ");
  return s.company_name ? s.company_name : names || "Naamloos";
}

/** Vorig verhaal (zelfde merk en taal) dat vóór deze datum live gaat: voor de interne link en de CTA. */
export async function previousStory(supabase: SupabaseClient, story: Story) {
  if (!story.publish_date) return null;
  const { data } = await supabase.from("stories").select("*, story_people(*)")
    .eq("brand", story.brand).eq("language", story.language)
    .lt("publish_date", story.publish_date).neq("id", story.id)
    .in("status", ["ingepland", "live"])
    .order("publish_date", { ascending: false }).limit(1);
  return (data?.[0] as Story | undefined) ?? null;
}
