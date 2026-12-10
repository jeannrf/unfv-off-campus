-- OFF CAMPUS — 0003: functions
-- All functions are SECURITY DEFINER with an empty search_path and fully
-- qualified names. Two groups:
--   (A) server-only: EXECUTE granted to service_role only. Called by Next.js
--       route handlers after validation and rate limiting.
--   (B) admin: EXECUTE granted to authenticated; each one re-checks the
--       caller's role with app.current_admin_role() (active + MFA) and writes
--       to access_audit.

-- ===========================================================================
-- Internal helpers
-- ===========================================================================
create function app.audit(p_action text, p_report_id uuid, p_metadata jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.access_audit (admin_id, report_id, action, metadata)
  values ((select auth.uid()), p_report_id, p_action, coalesce(p_metadata, '{}'::jsonb))
$$;

create function app.require_role(roles public.admin_role[]) returns public.admin_role
language plpgsql stable security definer set search_path = '' as $$
declare r public.admin_role;
begin
  r := app.current_admin_role();
  if r is null or not (r = any (roles)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return r;
end $$;

create function app.setting_int(p_key text, p_default integer) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select (value #>> '{}')::integer from public.app_settings where key = p_key), p_default)
$$;

-- Allowed status transitions per role. student_admin may only move a case
-- into review or ask for information; referral/resolution/closure belong to
-- institutional staff.
create function app.transition_allowed(p_role public.admin_role, p_from public.report_status, p_to public.report_status)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when p_from = p_to then false
    when p_role = 'student_admin' then (p_from, p_to) in (
      ('RECEIVED'::public.report_status,          'UNDER_REVIEW'::public.report_status),
      ('UNDER_REVIEW'::public.report_status,      'NEEDS_INFORMATION'::public.report_status),
      ('NEEDS_INFORMATION'::public.report_status, 'UNDER_REVIEW'::public.report_status))
    else (p_from, p_to) in (
      ('RECEIVED'::public.report_status,          'UNDER_REVIEW'::public.report_status),
      ('RECEIVED'::public.report_status,          'CLOSED'::public.report_status),
      ('UNDER_REVIEW'::public.report_status,      'NEEDS_INFORMATION'::public.report_status),
      ('UNDER_REVIEW'::public.report_status,      'REFERRED'::public.report_status),
      ('UNDER_REVIEW'::public.report_status,      'RESOLVED'::public.report_status),
      ('UNDER_REVIEW'::public.report_status,      'CLOSED'::public.report_status),
      ('NEEDS_INFORMATION'::public.report_status, 'UNDER_REVIEW'::public.report_status),
      ('NEEDS_INFORMATION'::public.report_status, 'CLOSED'::public.report_status),
      ('REFERRED'::public.report_status,          'UNDER_REVIEW'::public.report_status),
      ('REFERRED'::public.report_status,          'RESOLVED'::public.report_status),
      ('REFERRED'::public.report_status,          'CLOSED'::public.report_status),
      ('RESOLVED'::public.report_status,          'CLOSED'::public.report_status),
      ('RESOLVED'::public.report_status,          'UNDER_REVIEW'::public.report_status),
      ('CLOSED'::public.report_status,            'UNDER_REVIEW'::public.report_status))
  end
$$;

-- ===========================================================================
-- (A) Server-only functions
-- ===========================================================================

-- Fixed-window rate limiter. Returns true when the hit is allowed.
create function public.rate_limit_hit(p_bucket text, p_key_hash text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n integer;
begin
  insert into public.rate_limits as rl (bucket, key_hash, window_start, hits)
  values (p_bucket, p_key_hash, w, 1)
  on conflict (bucket, key_hash, window_start) do update set hits = rl.hits + 1
  returning hits into n;
  -- opportunistic cleanup of old windows
  delete from public.rate_limits where window_start < now() - interval '2 days';
  return n <= p_limit;
end $$;

create function public.submit_report(
  p_reference        text,
  p_category         public.report_category,
  p_description      text,
  p_faculty          text,
  p_location         text,
  p_incident_date    date,
  p_involved_parties text,
  p_submission_type  public.submission_type,
  p_token_hash       text,
  p_contact_type     public.contact_type default null,
  p_contact_cipher   text default null,
  p_category_detail  text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_submission_type = 'anonymous' and (p_contact_type is not null or p_contact_cipher is not null) then
    raise exception 'anonymous reports cannot carry contact data' using errcode = '22023';
  end if;
  if (p_contact_type is null) <> (p_contact_cipher is null) then
    raise exception 'contact type and value go together' using errcode = '22023';
  end if;

  insert into public.reports (reference, category, category_detail, description, faculty, location,
                              incident_date, involved_parties, submission_type)
  values (p_reference, p_category,
          case when p_category = 'other' then nullif(btrim(p_category_detail), '') end,
          p_description, nullif(btrim(p_faculty), ''),
          nullif(btrim(p_location), ''), p_incident_date,
          nullif(btrim(p_involved_parties), ''), p_submission_type)
  returning id into v_id;

  insert into public.report_tracking (report_id, token_hash, expires_at)
  values (v_id, p_token_hash,
          now() + make_interval(days => app.setting_int('tracking_token_days', 365)));

  if p_contact_cipher is not null then
    insert into public.report_contacts (report_id, contact_type, encrypted_contact_value)
    values (v_id, p_contact_type, p_contact_cipher);
  end if;

  insert into public.report_history (report_id, action, new_status, public_message)
  values (v_id, 'status_change', 'RECEIVED', 'Recibimos tu reporte.');

  return v_id;
end $$;

-- What the reporter may see. Never the testimony, contact, evidence or admins.
create function public.tracking_status(p_token_hash text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  t public.report_tracking;
  r public.reports;
begin
  select * into t from public.report_tracking where token_hash = p_token_hash;
  if not found or t.revoked_at is not null or t.expires_at < now() then
    return null;
  end if;
  select * into r from public.reports where id = t.report_id;
  return jsonb_build_object(
    'reference',  r.reference,
    'status',     r.status,
    'created_at', r.created_at,
    'updated_at', r.updated_at,
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('message', h.public_message, 'created_at', h.created_at)
                       order by h.created_at)
      from public.report_history h
      where h.report_id = r.id and h.public_message is not null), '[]'::jsonb)
  );
end $$;

-- Registers one uploaded evidence file for the report owning p_token_hash.
-- Enforces the max file count and the upload window atomically.
create function public.register_evidence(
  p_token_hash        text,
  p_storage_path      text,
  p_original_filename text,
  p_mime_type         text,
  p_file_size         integer,
  p_sha256            text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_report public.reports;
  v_count  integer;
  v_id     uuid;
begin
  select r.* into v_report
  from public.report_tracking t join public.reports r on r.id = t.report_id
  where t.token_hash = p_token_hash and t.revoked_at is null and t.expires_at > now()
  for update of r;
  if not found then
    raise exception 'unknown tracking code' using errcode = 'P0002';
  end if;
  if v_report.created_at < now() - make_interval(mins => app.setting_int('evidence_upload_window_minutes', 60)) then
    raise exception 'upload window closed' using errcode = '22023';
  end if;
  select count(*) into v_count from public.evidence where report_id = v_report.id;
  if v_count >= app.setting_int('evidence_max_files', 5) then
    raise exception 'too many files' using errcode = '22023';
  end if;
  if p_file_size > app.setting_int('evidence_max_mb', 4) * 1024 * 1024 then
    raise exception 'file too large' using errcode = '22023';
  end if;

  insert into public.evidence (report_id, storage_path, original_filename, mime_type, file_size, sha256)
  values (v_report.id, p_storage_path, p_original_filename, p_mime_type, p_file_size, p_sha256)
  returning id into v_id;
  return v_id;
end $$;

create function public.set_evidence_scan(p_evidence_id uuid, p_status public.scan_status)
returns void language sql security definer set search_path = '' as $$
  update public.evidence set scan_status = p_status, scanned_at = now() where id = p_evidence_id
$$;

-- Evidence still waiting for a malware scan (used by the scan job).
create function public.pending_evidence(p_limit integer default 20)
returns table (id uuid, storage_path text, mime_type text)
language sql stable security definer set search_path = '' as $$
  select e.id, e.storage_path, e.mime_type from public.evidence e
  where e.scan_status in ('pending', 'error') order by e.created_at limit p_limit
$$;

-- Retention: returns storage paths of evidence belonging to reports closed for
-- longer than the configured period, then deletes those reports (cascades).
create function public.purge_expired_reports()
returns table (storage_path text) language plpgsql security definer set search_path = '' as $$
declare
  v_days integer := app.setting_int('retention_closed_days', 730);
begin
  return query
    with doomed as (
      select r.id from public.reports r
      where r.status = 'CLOSED' and r.updated_at < now() - make_interval(days => v_days)
    ), paths as (
      select e.storage_path from public.evidence e where e.report_id in (select id from doomed)
    ), del as (
      delete from public.reports r where r.id in (select id from doomed) returning r.id
    )
    select p.storage_path from paths p;
  insert into public.access_audit (admin_id, report_id, action, metadata)
  values (null, null, 'retention.purge', jsonb_build_object('retention_days', v_days));
end $$;

-- Super admin bootstrap: only works while no super_admin exists.
create function public.bootstrap_super_admin(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.admin_profiles where role = 'super_admin') then
    raise exception 'a super_admin already exists; use the admin panel' using errcode = '42501';
  end if;
  insert into public.admin_profiles (user_id, role, active) values (p_user_id, 'super_admin', true);
  insert into public.access_audit (admin_id, action, metadata)
  values (p_user_id, 'admin.bootstrap', '{}'::jsonb);
end $$;

-- ===========================================================================
-- (B) Admin functions (authenticated + role check + audit)
-- ===========================================================================

-- Who am I? Works before MFA so the login flow can route correctly; it only
-- reveals the caller's own profile.
create function public.admin_whoami()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'role', p.role, 'active', p.active,
    'display_name', p.display_name, 'mfa', app.session_is_mfa())
  from public.admin_profiles p where p.user_id = (select auth.uid())
$$;

create function public.admin_get_report(p_report_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role public.admin_role;
  r public.reports;
begin
  v_role := app.require_role(array['student_admin', 'institutional_admin', 'super_admin']::public.admin_role[]);
  select * into r from public.reports where id = p_report_id;
  if not found then
    return null;
  end if;
  perform app.audit('report.view', r.id);
  return jsonb_build_object(
    'id', r.id, 'reference', r.reference, 'category', r.category,
    'category_detail', r.category_detail,
    'description', r.description, 'faculty', r.faculty, 'location', r.location,
    'incident_date', r.incident_date, 'involved_parties', r.involved_parties,
    'status', r.status, 'submission_type', r.submission_type,
    'created_at', r.created_at, 'updated_at', r.updated_at,
    'has_contact', exists (select 1 from public.report_contacts c where c.report_id = r.id),
    'viewer_role', v_role);
end $$;

create function public.admin_get_contact(p_report_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.report_contacts;
begin
  perform app.require_role(array['institutional_admin', 'super_admin']::public.admin_role[]);
  select * into c from public.report_contacts where report_id = p_report_id;
  if not found then
    return null;
  end if;
  perform app.audit('contact.view', p_report_id);
  return jsonb_build_object('contact_type', c.contact_type, 'encrypted_value', c.encrypted_contact_value);
end $$;

create function public.admin_change_status(
  p_report_id uuid, p_new_status public.report_status,
  p_internal_note text default null, p_public_message text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_role public.admin_role;
  v_old  public.report_status;
begin
  v_role := app.require_role(array['student_admin', 'institutional_admin', 'super_admin']::public.admin_role[]);
  select status into v_old from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'report not found' using errcode = 'P0002';
  end if;
  if p_new_status = 'REFERRED' then
    raise exception 'use admin_refer to refer a case' using errcode = '22023';
  end if;
  if not app.transition_allowed(v_role, v_old, p_new_status) then
    raise exception 'transition % -> % not allowed for %', v_old, p_new_status, v_role using errcode = '42501';
  end if;
  update public.reports set status = p_new_status where id = p_report_id;
  insert into public.report_history (report_id, admin_id, action, previous_status, new_status,
                                     internal_note, public_message)
  values (p_report_id, (select auth.uid()), 'status_change', v_old, p_new_status,
          nullif(btrim(p_internal_note), ''), nullif(btrim(p_public_message), ''));
  perform app.audit('report.status_change', p_report_id,
                    jsonb_build_object('from', v_old, 'to', p_new_status));
end $$;

create function public.admin_refer(p_report_id uuid, p_referred_to text,
                                   p_internal_note text default null, p_public_message text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_role public.admin_role;
  v_old  public.report_status;
begin
  v_role := app.require_role(array['institutional_admin', 'super_admin']::public.admin_role[]);
  if nullif(btrim(p_referred_to), '') is null then
    raise exception 'referred_to is required' using errcode = '22023';
  end if;
  select status into v_old from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'report not found' using errcode = 'P0002';
  end if;
  if not app.transition_allowed(v_role, v_old, 'REFERRED') then
    raise exception 'transition % -> REFERRED not allowed', v_old using errcode = '42501';
  end if;
  update public.reports set status = 'REFERRED' where id = p_report_id;
  insert into public.report_history (report_id, admin_id, action, previous_status, new_status,
                                     internal_note, public_message, referred_to)
  values (p_report_id, (select auth.uid()), 'referral', v_old, 'REFERRED',
          nullif(btrim(p_internal_note), ''), nullif(btrim(p_public_message), ''), btrim(p_referred_to));
  perform app.audit('report.referral', p_report_id, jsonb_build_object('from', v_old));
end $$;

-- Internal note (never public) or follow-up (may carry a public message).
create function public.admin_add_note(p_report_id uuid, p_kind public.history_action,
                                      p_internal_note text default null, p_public_message text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_role(array['student_admin', 'institutional_admin', 'super_admin']::public.admin_role[]);
  if p_kind not in ('internal_note', 'follow_up') then
    raise exception 'invalid note kind' using errcode = '22023';
  end if;
  if p_kind = 'internal_note' and p_public_message is not null then
    raise exception 'internal notes cannot carry a public message' using errcode = '22023';
  end if;
  if nullif(btrim(p_internal_note), '') is null and nullif(btrim(p_public_message), '') is null then
    raise exception 'empty note' using errcode = '22023';
  end if;
  if not exists (select 1 from public.reports where id = p_report_id) then
    raise exception 'report not found' using errcode = 'P0002';
  end if;
  insert into public.report_history (report_id, admin_id, action, internal_note, public_message)
  values (p_report_id, (select auth.uid()), p_kind,
          nullif(btrim(p_internal_note), ''), nullif(btrim(p_public_message), ''));
  update public.reports set updated_at = now() where id = p_report_id;
  perform app.audit('report.note', p_report_id, jsonb_build_object('kind', p_kind));
end $$;

-- Returns the storage path for a CLEAN file so the server can sign a
-- short-lived URL. Quarantined/infected files are never released.
create function public.admin_authorize_evidence(p_evidence_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare e public.evidence;
begin
  perform app.require_role(array['student_admin', 'institutional_admin', 'super_admin']::public.admin_role[]);
  select * into e from public.evidence where id = p_evidence_id;
  if not found then
    raise exception 'evidence not found' using errcode = 'P0002';
  end if;
  if e.scan_status <> 'clean' then
    raise exception 'evidence is quarantined (%)', e.scan_status using errcode = '42501';
  end if;
  perform app.audit('evidence.download', e.report_id, jsonb_build_object('evidence_id', e.id));
  return e.storage_path;
end $$;

create function public.admin_revoke_tracking(p_report_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_role(array['institutional_admin', 'super_admin']::public.admin_role[]);
  update public.report_tracking set revoked_at = now()
  where report_id = p_report_id and revoked_at is null;
  perform app.audit('tracking.revoke', p_report_id);
end $$;

create function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_role(array['student_admin', 'institutional_admin', 'super_admin']::public.admin_role[]);
  return jsonb_build_object(
    'total', (select count(*) from public.reports),
    'by_status', coalesce((select jsonb_object_agg(status, n) from
        (select status, count(*) n from public.reports group by status) s), '{}'::jsonb),
    'by_category', coalesce((select jsonb_object_agg(category, n) from
        (select category, count(*) n from public.reports group by category) s), '{}'::jsonb),
    'by_faculty', coalesce((select jsonb_agg(jsonb_build_object('faculty', f, 'count', n) order by n desc) from
        (select coalesce(faculty, 'Sin especificar') f, count(*) n from public.reports
         group by 1 order by 2 desc limit 12) s), '[]'::jsonb),
    'by_week', coalesce((select jsonb_agg(jsonb_build_object('week', w, 'count', n) order by w) from
        (select date_trunc('week', created_at)::date w, count(*) n from public.reports
         where created_at > now() - interval '12 weeks' group by 1) s), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------------
-- Admin management (super_admin only; nobody can change their own profile)
-- ---------------------------------------------------------------------------
create function public.admin_list_admins()
returns table (user_id uuid, email text, role public.admin_role, active boolean,
               display_name text, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  return query
    select p.user_id, u.email::text, p.role, p.active, p.display_name, p.created_at, u.last_sign_in_at
    from public.admin_profiles p join auth.users u on u.id = p.user_id
    order by p.created_at;
end $$;

create function public.admin_create_profile(p_user_id uuid, p_role public.admin_role, p_display_name text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  if p_user_id = (select auth.uid()) then
    raise exception 'cannot modify your own profile' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  insert into public.admin_profiles (user_id, role, active, display_name, created_by)
  values (p_user_id, p_role, true, nullif(btrim(p_display_name), ''), (select auth.uid()));
  perform app.audit('admin.create', null, jsonb_build_object('user_id', p_user_id, 'role', p_role));
end $$;

create function public.admin_update_profile(p_user_id uuid, p_role public.admin_role, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare old public.admin_profiles;
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  if p_user_id = (select auth.uid()) then
    raise exception 'cannot modify your own profile' using errcode = '42501';
  end if;
  select * into old from public.admin_profiles where user_id = p_user_id for update;
  if not found then
    raise exception 'admin not found' using errcode = 'P0002';
  end if;
  update public.admin_profiles set role = p_role, active = p_active where user_id = p_user_id;
  perform app.audit('admin.update', null, jsonb_build_object(
    'user_id', p_user_id, 'from_role', old.role, 'to_role', p_role,
    'from_active', old.active, 'to_active', p_active));
end $$;

create function public.admin_update_setting(p_key text, p_value integer)
returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  select value into old from public.app_settings where key = p_key for update;
  if not found then
    raise exception 'unknown setting' using errcode = 'P0002';
  end if;
  if p_value < 1 or p_value > 3650 then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  update public.app_settings set value = to_jsonb(p_value), updated_by = (select auth.uid()), updated_at = now()
  where key = p_key;
  perform app.audit('settings.update', null, jsonb_build_object('key', p_key, 'from', old, 'to', p_value));
end $$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.rate_limit_hit(text, text, integer, integer),
  public.submit_report(text, public.report_category, text, text, text, date, text,
                       public.submission_type, text, public.contact_type, text, text),
  public.tracking_status(text),
  public.register_evidence(text, text, text, text, integer, text),
  public.set_evidence_scan(uuid, public.scan_status),
  public.pending_evidence(integer),
  public.purge_expired_reports(),
  public.bootstrap_super_admin(uuid)
to service_role;

grant execute on function
  public.admin_whoami(),
  public.admin_get_report(uuid),
  public.admin_get_contact(uuid),
  public.admin_change_status(uuid, public.report_status, text, text),
  public.admin_refer(uuid, text, text, text),
  public.admin_add_note(uuid, public.history_action, text, text),
  public.admin_authorize_evidence(uuid),
  public.admin_revoke_tracking(uuid),
  public.admin_dashboard_stats(),
  public.admin_list_admins(),
  public.admin_create_profile(uuid, public.admin_role, text),
  public.admin_update_profile(uuid, public.admin_role, boolean),
  public.admin_update_setting(text, integer)
to authenticated;

-- app.* internals: authenticated needs the read helpers used inside policies,
-- but must not call the write helper directly.
revoke execute on function app.audit(text, uuid, jsonb) from authenticated, public;
grant execute on function app.audit(text, uuid, jsonb) to service_role;
