create or replace function public.storage_used_bytes() returns bigint
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(size_bytes), 0)::bigint from public.story_files;
$$;
revoke execute on function public.storage_used_bytes() from public, anon;
grant execute on function public.storage_used_bytes() to authenticated;
