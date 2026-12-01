-- Logboek van de verhalentaak (skill firm24-ondernemersverhalen): één regel per geschreven verhaal.
-- De geplande taak leest de laatste regels om vorm, opening en toon te variëren, en schrijft er na elk verhaal één bij.
create table if not exists public.story_log (
  id uuid primary key default gen_random_uuid(),
  datum date not null default current_date,
  story_id uuid references public.stories(id) on delete set null,
  bedrijf text not null,
  vorm text not null,
  opening text not null,
  toon text not null,
  ruggengraat text not null,
  created_at timestamptz not null default now()
);
create index if not exists story_log_datum_idx on public.story_log (datum desc, created_at desc);

alter table public.story_log enable row level security;
drop policy if exists "leden volledige toegang" on public.story_log;
create policy "leden volledige toegang" on public.story_log
  for all using (public.is_member()) with check (public.is_member());

grant select, insert, update, delete on public.story_log to authenticated;
grant all on public.story_log to service_role;
