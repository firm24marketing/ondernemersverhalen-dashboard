alter table public.stories add column canva_url text;
-- max 5 MB per bestand: alleen definitieve (gecomprimeerde) foto's en documenten, geen originelen
update storage.buckets set file_size_limit = 5242880 where id = 'verhalen';
