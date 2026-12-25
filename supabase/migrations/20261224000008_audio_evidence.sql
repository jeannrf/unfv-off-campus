-- Audio evidence: the form compresses it to MP3 (audio/mpeg) before sending it.
-- Only adds a permitted type; existing rows and files are not touched. Safe to
-- run before the new code is deployed, and safe to run twice.

alter table public.evidence drop constraint if exists evidence_mime_type_check;
alter table public.evidence add constraint evidence_mime_type_check
  check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'audio/mpeg'));

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    update storage.buckets
    set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'audio/mpeg']
    where id = 'evidence';
  end if;
end $$;
