create or replace function public.database_size_bytes() returns bigint
language sql stable security definer set search_path = public as $$
  select pg_database_size(current_database())::bigint;
$$;
revoke execute on function public.database_size_bytes() from public, anon;
grant execute on function public.database_size_bytes() to authenticated;
