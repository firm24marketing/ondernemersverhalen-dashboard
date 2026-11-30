-- Ondernemersverhalen-dashboard (Firm24 + Ligo)
-- Eerste opzet van het datamodel. Draai dit in de SQL-editor van Supabase of via de Supabase-koppeling.

-- ============ Gebruikers ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ============ Verhalen ============
-- Eén rij per verhaal (= per bedrijf). Ondernemers staan in story_people.
create type public.story_status as enum (
  'aangemeld',              -- reactie op uitnodiging binnen
  'vragenlijst_gestuurd',
  'antwoorden_ontvangen',
  'verhaal_schrijven',      -- interview klaar, verhaal nog maken
  'verhaal_check',          -- eigen controle (feitencheck)
  'bij_ondernemer',         -- verhaal ter review bij ondernemer (mail 3)
  'aanpassingen',           -- feedback verwerken
  'akkoord',                -- akkoord, nog geen datum
  'ingepland',              -- datum + draft in CMS
  'live',
  'geen_interesse'
);

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  brand text not null default 'firm24' check (brand in ('firm24', 'ligo')),
  language text not null default 'nl' check (language in ('nl', 'en')),
  status public.story_status not null default 'aangemeld',
  status_note text,                     -- vrije toelichting, bv. "foto nog"
  company_name text,
  website text,
  slug text,

  -- data per fase
  first_response_at date,
  questionnaire_sent_at date,
  answers_received_at date,
  follow_up_at date,                    -- "Maken en sturen [datum]"
  story_sent_at date,
  approved_at date,
  publish_date date,
  live_at date,

  photo_ok boolean not null default false,

  -- links
  interview_doc_url text,
  story_doc_url text,
  drive_folder_url text,
  cms_id text,
  cms_url text,
  live_url text,
  linkedin_url text,

  -- inhoud
  title text,
  meta_title text,
  meta_description text,
  intro_quote text,
  story_markdown text,                  -- het verhaal zelf
  interview jsonb,                      -- interview.json (vragen + antwoorden)
  cta_variant_id uuid,
  notes text,

  legacy jsonb,                         -- ruwe rij uit Sheet/Notion bij de overzetting
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index stories_brand_status_idx on public.stories (brand, status);
create index stories_publish_date_idx on public.stories (publish_date);

create table public.story_people (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  gender text check (gender in ('m', 'v', 'x')),  -- voor alt-tekst "oprichter/oprichtster"
  is_primary boolean not null default false,
  linkedin text,
  position int not null default 0
);
create index story_people_story_idx on public.story_people (story_id);
create index story_people_email_idx on public.story_people (lower(email));

-- Losse teksten per verhaal: LinkedIn-post, Instagram, mails, enz.
create table public.story_texts (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  kind text not null,   -- linkedin | instagram | mail_1 | mail_2 | mail_3 | mail_datum | mail_5 | overig
  label text,
  content text not null default '',
  updated_at timestamptz not null default now(),
  unique (story_id, kind)
);

-- Bestanden in Supabase Storage (bucket "verhalen")
create table public.story_files (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  kind text not null check (kind in ('foto_origineel', 'foto_definitief', 'interview', 'verhaal', 'overig')),
  path text not null,         -- pad in de bucket
  name text not null,
  mime text,
  size_bytes bigint,
  width int,
  height int,
  alt_text text,
  created_at timestamptz not null default now()
);
create index story_files_story_idx on public.story_files (story_id);

-- Historie / tijdlijn
create table public.story_events (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  type text not null,          -- status | notitie | mail | systeem
  message text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index story_events_story_idx on public.story_events (story_id, created_at desc);

-- CTA-varianten "Tot slot" per merk en taal, op volgorde
create table public.cta_variants (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (brand in ('firm24', 'ligo')),
  language text not null check (language in ('nl', 'en')),
  number int not null,
  content text not null,
  unique (brand, language, number)
);

alter table public.stories
  add constraint stories_cta_fk foreign key (cta_variant_id) references public.cta_variants(id) on delete set null;

-- updated_at automatisch bijwerken
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger stories_touch before update on public.stories for each row execute function public.touch_updated_at();
create trigger story_texts_touch before update on public.story_texts for each row execute function public.touch_updated_at();

-- Statuswijziging automatisch in de historie
create or replace function public.log_status_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.story_events (story_id, type, message, created_by)
    values (new.id, 'status', 'Status: ' || old.status || ' → ' || new.status, auth.uid());
  end if;
  return new;
end; $$;
create trigger stories_status_log after update on public.stories for each row execute function public.log_status_change();

-- ============ Beveiliging (RLS) ============
alter table public.profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_people enable row level security;
alter table public.story_texts enable row level security;
alter table public.story_files enable row level security;
alter table public.story_events enable row level security;
alter table public.cta_variants enable row level security;

create policy "leden lezen profielen" on public.profiles for select using (public.is_member());
create policy "admins beheren profielen" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['stories','story_people','story_texts','story_files','story_events','cta_variants'] loop
    execute format('create policy "leden volledige toegang" on public.%I for all using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

-- ============ Opslag ============
insert into storage.buckets (id, name, public) values ('verhalen', 'verhalen', false)
on conflict (id) do nothing;

create policy "leden lezen bestanden" on storage.objects for select
  using (bucket_id = 'verhalen' and public.is_member());
create policy "leden uploaden bestanden" on storage.objects for insert
  with check (bucket_id = 'verhalen' and public.is_member());
create policy "leden wijzigen bestanden" on storage.objects for update
  using (bucket_id = 'verhalen' and public.is_member());
create policy "leden verwijderen bestanden" on storage.objects for delete
  using (bucket_id = 'verhalen' and public.is_member());
