-- OFF CAMPUS — 0004: private evidence bucket
-- The bucket is private and has NO storage.objects policies for anon or
-- authenticated: only the server (service_role) can write objects and mint
-- short-lived signed URLs, after public.admin_authorize_evidence() approved
-- the caller and wrote the audit row.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('evidence', 'evidence', false, 4 * 1024 * 1024,
            array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    on conflict (id) do update
      set public = false,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end $$;
