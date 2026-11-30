import type { SupabaseClient } from "@supabase/supabase-js";
import type { BrandFilter } from "./brand";
import type { Person, Story } from "./types";

export async function listStories(supabase: SupabaseClient, merk: BrandFilter, q?: string) {
  let query = supabase.from("stories").select("*, story_people(*)").order("updated_at", { ascending: false });
  if (merk !== "alle") query = query.eq("brand", merk);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  let stories = (data ?? []) as Story[];
  if (q) {
    const needle = q.toLowerCase();
    stories = stories.filter((s) =>
      [s.company_name, ...(s.story_people ?? []).flatMap((p) => [p.name, p.email])]
        .some((v) => v?.toLowerCase().includes(needle)));
  }
  for (const s of stories) s.story_people?.sort(sortPeople);
  return stories;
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
