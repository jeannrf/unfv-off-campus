-- OFF CAMPUS — 0001: core schema
-- Tables, enums, constraints and indexes. Access control lives in 0002 (RLS)
-- and 0003 (functions). No binary data is stored in Postgres.

create extension if not exists pgcrypto with schema extensions;

-- Private helper schema: never exposed through the Data API (PostgREST only
-- serves `public`). Helpers here are called from policies and functions.
create schema if not exists app;
revoke all on schema app from public;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.report_status as enum (
  'RECEIVED', 'UNDER_REVIEW', 'NEEDS_INFORMATION', 'REFERRED', 'RESOLVED', 'CLOSED'
);

create type public.report_category as enum (
  'harassment',            -- Acoso u hostigamiento
  'abuse_of_authority',    -- Abuso de autoridad
  'discrimination',        -- Discriminación
  'psychological_abuse',   -- Maltrato psicológico
  'academic_irregularity', -- Irregularidad académica
  'inappropriate_conduct', -- Conducta inapropiada
  'other'                  -- Otro
);

create type public.submission_type as enum ('anonymous', 'confidential');

create type public.admin_role as enum ('student_admin', 'institutional_admin', 'super_admin');

create type public.scan_status as enum ('pending', 'clean', 'infected', 'error');

create type public.contact_type as enum ('email', 'phone', 'other');

create type public.history_action as enum ('status_change', 'internal_note', 'follow_up', 'referral');

-- ---------------------------------------------------------------------------
-- reports: the testimony. Never public.
-- ---------------------------------------------------------------------------
create table public.reports (
  id               uuid primary key default gen_random_uuid(),
  -- Short human reference (e.g. OC-7K3M9Q). Not a secret and NOT the
  -- tracking token: knowing it grants nothing on the public side.
  reference        text not null unique check (reference ~ '^OC-[0-9A-HJKMNP-TV-Z]{6}$'),
  category         public.report_category not null,
  -- What the reporter wrote when they picked "other". Never allowed otherwise.
  category_detail  text check (category_detail is null or (category = 'other' and char_length(category_detail) between 3 and 120)),
  description      text not null check (char_length(description) between 30 and 10000),
  faculty          text check (faculty is null or char_length(faculty) <= 120),
  location         text check (location is null or char_length(location) <= 200),
  incident_date    date check (incident_date is null or incident_date <= (now() at time zone 'America/Lima')::date),
  involved_parties text check (involved_parties is null or char_length(involved_parties) <= 500),
  status           public.report_status not null default 'RECEIVED',
  submission_type  public.submission_type not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index reports_status_idx     on public.reports (status);
create index reports_category_idx   on public.reports (category);
create index reports_faculty_idx    on public.reports (faculty);
create index reports_created_at_idx on public.reports (created_at desc);
create index reports_type_idx       on public.reports (submission_type);

-- ---------------------------------------------------------------------------
-- evidence: metadata only; the bytes live in the private `evidence` bucket.
-- ---------------------------------------------------------------------------
create table public.evidence (
  id                uuid primary key default gen_random_uuid(),
  report_id         uuid not null references public.reports (id) on delete cascade,
  storage_path      text not null unique,
  original_filename text not null check (char_length(original_filename) <= 255),
  mime_type         text not null check (mime_type in (
                      'image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size         integer not null check (file_size > 0),
  sha256            text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  scan_status       public.scan_status not null default 'pending',
  scanned_at        timestamptz,
  created_at        timestamptz not null default now()
);

create index evidence_report_idx on public.evidence (report_id);

-- ---------------------------------------------------------------------------
-- report_contacts: separated from the testimony, encrypted at the app layer
-- (AES-256-GCM, key outside the database).
-- ---------------------------------------------------------------------------
create table public.report_contacts (
  id                      uuid primary key default gen_random_uuid(),
  report_id               uuid not null unique references public.reports (id) on delete cascade,
  contact_type            public.contact_type not null,
  encrypted_contact_value text not null check (encrypted_contact_value ~ '^v1:'),
  created_at              timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- admin_profiles: who is an administrator and with which role.
-- ---------------------------------------------------------------------------
create table public.admin_profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         public.admin_role not null,
  active       boolean not null default true,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- report_history: append-only management log.
-- internal_note is never shown publicly; public_message is the only text the
-- reporter can read on /seguimiento.
-- ---------------------------------------------------------------------------
create table public.report_history (
  id              uuid primary key default gen_random_uuid(),
  report_id       uuid not null references public.reports (id) on delete cascade,
  admin_id        uuid references auth.users (id) on delete set null,
  action          public.history_action not null,
  previous_status public.report_status,
  new_status      public.report_status,
  internal_note   text check (internal_note is null or char_length(internal_note) <= 4000),
  public_message  text check (public_message is null or char_length(public_message) <= 600),
  referred_to     text check (referred_to is null or char_length(referred_to) <= 200),
  created_at      timestamptz not null default now(),
  check (action <> 'status_change' or new_status is not null),
  check (action <> 'referral' or referred_to is not null)
);

create index report_history_report_idx on public.report_history (report_id, created_at);

-- ---------------------------------------------------------------------------
-- report_tracking: only the HMAC of the private code is stored.
-- ---------------------------------------------------------------------------
create table public.report_tracking (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid not null references public.reports (id) on delete cascade,
  token_hash  text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);

create index report_tracking_report_idx on public.report_tracking (report_id);

-- ---------------------------------------------------------------------------
-- access_audit: append-only record of sensitive reads and operations.
-- ---------------------------------------------------------------------------
create table public.access_audit (
  id         uuid primary key default gen_random_uuid(),
  admin_id   uuid references auth.users (id) on delete set null,
  report_id  uuid references public.reports (id) on delete set null,
  action     text not null check (action ~ '^[a-z_]+\.[a-z_]+$'),
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index access_audit_created_idx on public.access_audit (created_at desc);
create index access_audit_admin_idx   on public.access_audit (admin_id);

-- ---------------------------------------------------------------------------
-- rate_limits: fixed-window counters keyed by an HMAC (never a raw IP).
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  bucket       text not null,
  key_hash     text not null,
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, key_hash, window_start)
);

-- ---------------------------------------------------------------------------
-- app_settings: administrative configuration (super_admin only writes).
-- ---------------------------------------------------------------------------
create table public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value) values
  ('tracking_token_days',   '365'::jsonb),
  ('evidence_max_files',    '5'::jsonb),
  ('evidence_max_mb',       '4'::jsonb),
  ('evidence_upload_window_minutes', '60'::jsonb),
  ('retention_closed_days', '730'::jsonb);

-- updated_at maintenance
create function app.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger reports_touch before update on public.reports
  for each row execute function app.touch_updated_at();
create trigger admin_profiles_touch before update on public.admin_profiles
  for each row execute function app.touch_updated_at();

-- Append-only guards: even the table owner path used by functions cannot
-- rewrite history or audit rows (service_role bypasses RLS, not triggers).
create function app.forbid_mutation() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'append_only: % rows cannot be modified or deleted', tg_table_name
    using errcode = '42501';
end $$;

create trigger report_history_append_only before update or delete on public.report_history
  for each row when (pg_trigger_depth() = 0)
  execute function app.forbid_mutation();
create trigger access_audit_append_only before update or delete on public.access_audit
  for each row when (pg_trigger_depth() = 0)
  execute function app.forbid_mutation();
