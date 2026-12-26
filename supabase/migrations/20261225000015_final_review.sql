-- OFF CAMPUS — 0015: fixes from the final review (2026-12-25).
-- Apply it BEFORE deploying the matching code: the retention task needs
-- evidence_purged().

-- 1. Files to delete are remembered until Storage confirms. Before, their paths
--    were returned once, so a failure left the pictures and voices behind.
create table if not exists public.evidence_purge_queue (
  storage_path text primary key,
  queued_at    timestamptz not null default now()
);
alter table public.evidence_purge_queue enable row level security;
revoke all on public.evidence_purge_queue from anon, authenticated;
grant all on public.evidence_purge_queue to service_role;

-- Returns up to 500 pending paths; call it again after evidence_purged() until
-- it returns none. The audit row is written only when something was deleted.
create or replace function public.purge_expired_reports()
returns table (storage_path text) language plpgsql security definer set search_path = '' as $$
declare
  v_days integer := app.setting_int('retention_closed_days', 730);
  v_ids  uuid[];
begin
  -- "for update" waits for a report being reopened right now, and skips it.
  select array_agg(d.id) into v_ids from (
    select r.id from public.reports r
    where r.status in ('RESOLVED', 'CLOSED')
      and r.updated_at < now() - make_interval(days => v_days)
    for update
  ) d;
  if v_ids is not null then
    insert into public.evidence_purge_queue (storage_path)
    select e.storage_path from public.evidence e where e.report_id = any (v_ids)
    on conflict do nothing;
    delete from public.reports r where r.id = any (v_ids);
    insert into public.access_audit (admin_id, report_id, action, metadata)
    values (null, null, 'retention.purge',
            jsonb_build_object('retention_days', v_days, 'reports', cardinality(v_ids)));
  end if;
  return query
    select q.storage_path from public.evidence_purge_queue q order by q.queued_at, q.storage_path limit 500;
end $$;

-- Forgets the files Storage has confirmed as deleted.
create or replace function public.evidence_purged(p_paths text[])
returns void language sql security definer set search_path = '' as $$
  delete from public.evidence_purge_queue where storage_path = any (p_paths)
$$;
revoke all on function public.evidence_purged(text[]) from public, anon, authenticated;
grant execute on function public.evidence_purged(text[]) to service_role;

-- 2. What the reporter wrote is only read through admin_get_report(), which
--    leaves a trace. The panel never read these columns directly.
revoke select (category_detail, faculty, location, incident_date) on public.reports from authenticated;

-- 3. Two super admins deactivating each other at the same instant would leave
--    none. One waits for the other, and then its own role is checked again.
create or replace function public.admin_update_profile(p_user_id uuid, p_role public.admin_role, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare old public.admin_profiles;
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  perform pg_advisory_xact_lock(hashtext('offcampus.admin_profiles'));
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

-- 4. Same rules, checked once per query instead of once per row.
alter policy reports_admin_read on public.reports using ((select app.is_admin()));
alter policy evidence_admin_read on public.evidence using ((select app.is_admin()));
alter policy history_admin_read on public.report_history using ((select app.is_admin()));
alter policy settings_admin_read on public.app_settings using ((select app.is_admin()));
alter policy audit_super_read on public.access_audit
  using ((select app.has_role(array['super_admin']::public.admin_role[])));
alter policy admin_profiles_super_read on public.admin_profiles
  using ((select app.has_role(array['super_admin']::public.admin_role[])));

create index if not exists access_audit_report_idx on public.access_audit (report_id);

-- 5. Saving the intake form without changing anything is not recorded.
create or replace function public.admin_set_intake(p_open boolean, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_open    jsonb;
  old_message jsonb;
  v_message   text := btrim(coalesce(p_message, ''));
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  if p_open is null or char_length(v_message) > 300 then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  select value into old_open from public.app_settings where key = 'intake_open' for update;
  select value into old_message from public.app_settings where key = 'intake_message' for update;
  if old_open = to_jsonb(p_open) and old_message = to_jsonb(v_message) then
    return;
  end if;
  update public.app_settings set value = to_jsonb(p_open), updated_by = (select auth.uid()), updated_at = now()
  where key = 'intake_open';
  update public.app_settings set value = to_jsonb(v_message), updated_by = (select auth.uid()), updated_at = now()
  where key = 'intake_message';
  perform app.audit('settings.update', null, jsonb_build_object('key', 'intake_open', 'from', old_open, 'to', p_open));
end $$;

-- 6. Weeks start on Monday in Lima, not in UTC.
create or replace function public.admin_dashboard_stats()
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
        (select date_trunc('week', created_at at time zone 'America/Lima')::date w, count(*) n from public.reports
         where created_at > now() - interval '12 weeks' group by 1) s), '[]'::jsonb)
  );
end $$;
