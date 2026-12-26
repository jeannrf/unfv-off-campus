-- OFF CAMPUS — 0012: reviewed reports are kept for at least 90 days (owner's
-- decision, 2026-12-25). The purge cannot be undone, so a mistyped "1" must
-- never reach it. Mirrors MIN_RETENTION_DAYS in src/lib/validation.ts.
-- Do not run it again once 0014 is applied: it would undo it.

update public.app_settings set value = to_jsonb(90), updated_at = now()
where key = 'retention_closed_days' and (value #>> '{}')::integer < 90;

create or replace function public.admin_update_setting(p_key text, p_value integer)
returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform app.require_role(array['student_admin', 'super_admin']::public.admin_role[]);
  select value into old from public.app_settings where key = p_key for update;
  if not found then
    raise exception 'unknown setting' using errcode = 'P0002';
  end if;
  if p_value is null or p_value > 3650
     or p_value < (case when p_key = 'retention_closed_days' then 90 else 1 end) then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  update public.app_settings set value = to_jsonb(p_value), updated_by = (select auth.uid()), updated_at = now()
  where key = p_key;
  perform app.audit('settings.update', null, jsonb_build_object('key', p_key, 'from', old, 'to', p_value));
end $$;
