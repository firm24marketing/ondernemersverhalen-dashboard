-- Antwoorden op de vragenlijst, per vraag (1-16). Antwoord als markdown: alinea's gescheiden
-- door een lege regel, **vet**, *cursief*, [tekst](url). Claude kan dit via de Supabase-connector vullen.
create table if not exists public.interview_answers (
  story_id uuid not null references public.stories(id) on delete cascade,
  nr int not null check (nr between 1 and 16),
  antwoord text not null default '',
  updated_at timestamptz not null default now(),
  primary key (story_id, nr)
);

alter table public.interview_answers enable row level security;
drop policy if exists "leden volledige toegang" on public.interview_answers;
create policy "leden volledige toegang" on public.interview_answers
  for all using (public.is_member()) with check (public.is_member());

grant select, insert, update, delete on public.interview_answers to authenticated;
grant all on public.interview_answers to service_role;

drop trigger if exists interview_answers_touch on public.interview_answers;
create trigger interview_answers_touch before update on public.interview_answers
  for each row execute function public.touch_updated_at();
