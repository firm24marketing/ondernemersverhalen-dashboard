-- Nieuwe Supabase-projecten geven 'authenticated' niet meer automatisch rechten op tabellen in public.
-- RLS bepaalt daarna wie welke rijen ziet.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage on type public.story_status to authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
