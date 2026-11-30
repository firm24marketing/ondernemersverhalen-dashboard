export type Brand = "firm24" | "ligo";
export type Language = "nl" | "en";
export type StoryStatus =
  | "aangemeld" | "vragenlijst_gestuurd" | "antwoorden_ontvangen" | "verhaal_schrijven"
  | "verhaal_check" | "bij_ondernemer" | "aanpassingen" | "akkoord" | "ingepland" | "live" | "geen_interesse";

export interface Person {
  id: string; story_id: string; name: string; email: string | null; phone: string | null;
  gender: "m" | "v" | "x" | null; is_primary: boolean; linkedin: string | null; position: number;
}
export interface StoryFile {
  id: string; story_id: string; kind: "foto_origineel" | "foto_definitief" | "interview" | "verhaal" | "overig";
  path: string; name: string; mime: string | null; size_bytes: number | null;
  width: number | null; height: number | null; alt_text: string | null; created_at: string;
}
export interface StoryText { id: string; story_id: string; kind: string; label: string | null; content: string; updated_at: string }
export interface StoryEvent { id: string; story_id: string; type: string; message: string; created_at: string }
export interface CtaVariant { id: string; brand: Brand; language: Language; number: number; content: string }
export interface Story {
  id: string; brand: Brand; language: Language; status: StoryStatus; status_note: string | null;
  company_name: string | null; website: string | null; slug: string | null;
  first_response_at: string | null; questionnaire_sent_at: string | null; answers_received_at: string | null;
  follow_up_at: string | null; story_sent_at: string | null; approved_at: string | null;
  publish_date: string | null; live_at: string | null; photo_ok: boolean;
  interview_doc_url: string | null; story_doc_url: string | null; drive_folder_url: string | null;
  cms_id: string | null; cms_url: string | null; notion_url: string | null; canva_url: string | null; live_url: string | null; linkedin_url: string | null;
  title: string | null; meta_title: string | null; meta_description: string | null; intro_quote: string | null;
  story_markdown: string | null; interview: unknown; cta_variant_id: string | null; notes: string | null;
  created_at: string; updated_at: string;
  story_people?: Person[];
  /** Afgeleid: meest recente activiteit (datums + statuswijzigingen/notities). */
  last_activity?: string | null;
}
