-- OFF CAMPUS — 0002: privileges and Row Level Security
--
-- Model:
--   * anon (public anon key) gets NOTHING. Public submission and tracking go
--     through Next.js route handlers that hold the service_role key on the
--     server, apply rate limits, and call service_role-only functions.
--   * authenticated users get read access only when they are an ACTIVE admin
--     whose session passed MFA (aal2). Sensitive columns (testimony, contact,
--     storage paths) are not granted at all: they are reachable only through
--     SECURITY DEFINER functions that check the role and write audit rows.
--   * No table grants INSERT/UPDATE/DELETE to anon or authenticated.

-- ---------------------------------------------------------------------------
-- Helpers (schema app, not exposed)
-- ---------------------------------------------------------------------------
create function app.session_is_mfa() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;

-- Role of the caller, or NULL when not an active admin with an MFA session.
create function app.current_admin_role() returns public.admin_role
language sql stable security definer set search_path = '' as $$
  select p.role
  from public.admin_profiles p
  where p.user_id = (select auth.uid())
    and p.active
    and app.session_is_mfa()
$$;

create function app.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select app.current_admin_role() is not null
$$;

create function app.has_role(roles public.admin_role[]) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(app.current_admin_role() = any (roles), false)
$$;

grant usage on schema app to authenticated, service_role;
grant execute on all functions in schema app to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Baseline: revoke everything Supabase grants by default on public tables.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

alter table public.reports          enable row level security;
alter table public.evidence         enable row level security;
alter table public.report_contacts  enable row level security;
alter table public.admin_profiles   enable row level security;
alter table public.report_history   enable row level security;
alter table public.report_tracking  enable row level security;
alter table public.access_audit     enable row level security;
alter table public.rate_limits      enable row level security;
alter table public.app_settings     enable row level security;

-- ---------------------------------------------------------------------------
-- reports: admins read the NON-testimony columns directly (listing, filters).
-- description and involved_parties: only via public.admin_get_report().
-- ---------------------------------------------------------------------------
grant select (id, reference, category, category_detail, faculty, location, incident_date,
              status, submission_type, created_at, updated_at)
  on public.reports to authenticated;

create policy reports_admin_read on public.reports
  for select to authenticated using (app.is_admin());

-- ---------------------------------------------------------------------------
-- evidence: admins see metadata; storage_path is not granted (download goes
-- through public.admin_authorize_evidence(), which audits).
-- ---------------------------------------------------------------------------
grant select (id, report_id, original_filename, mime_type, file_size,
              scan_status, scanned_at, created_at)
  on public.evidence to authenticated;

create policy evidence_admin_read on public.evidence
  for select to authenticated using (app.is_admin());

-- ---------------------------------------------------------------------------
-- report_contacts: no direct grant to anyone but service_role. Policy kept as
-- defense in depth in case a grant is ever added by mistake.
-- ---------------------------------------------------------------------------
create policy contacts_senior_read on public.report_contacts
  for select to authenticated
  using (app.has_role(array['institutional_admin', 'super_admin']::public.admin_role[]));

-- ---------------------------------------------------------------------------
-- admin_profiles: each admin reads their own row (needed before MFA to know
-- whether to show the panel); super_admin reads all. No direct writes.
-- ---------------------------------------------------------------------------
grant select on public.admin_profiles to authenticated;

create policy admin_profiles_self_read on public.admin_profiles
  for select to authenticated using (user_id = (select auth.uid()));

create policy admin_profiles_super_read on public.admin_profiles
  for select to authenticated using (app.has_role(array['super_admin']::public.admin_role[]));

-- ---------------------------------------------------------------------------
-- report_history: every admin reads it; writes only through functions.
-- ---------------------------------------------------------------------------
grant select on public.report_history to authenticated;

create policy history_admin_read on public.report_history
  for select to authenticated using (app.is_admin());

-- ---------------------------------------------------------------------------
-- access_audit: super_admin reads; nobody writes directly; nobody deletes.
-- ---------------------------------------------------------------------------
grant select on public.access_audit to authenticated;

create policy audit_super_read on public.access_audit
  for select to authenticated using (app.has_role(array['super_admin']::public.admin_role[]));

-- ---------------------------------------------------------------------------
-- app_settings: admins read; super_admin writes through a function.
-- ---------------------------------------------------------------------------
grant select on public.app_settings to authenticated;

create policy settings_admin_read on public.app_settings
  for select to authenticated using (app.is_admin());

-- report_tracking, rate_limits: no grants, no policies => deny all except
-- service_role (which the server uses inside the functions below).
grant all on all tables in schema public to service_role;
