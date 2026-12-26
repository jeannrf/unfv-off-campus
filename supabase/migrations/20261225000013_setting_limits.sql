-- OFF CAMPUS — 0013: every setting has its own range (owner's decision,
-- 2026-12-25) instead of 1 to 3650 for all. Replaces the check from 0012.
-- Mirrors SETTING_LIMITS in src/lib/validation.ts.
-- Do not run it again once 0014 is applied.

create or replace function app.setting_range(p_key text)
returns int4range language sql immutable set search_path = '' as $$
  select case p_key
    when 'evidence_max_files'             then int4range(1, 5, '[]')
    when 'evidence_max_mb'                then int4range(1, 4, '[]')
    when 'evidence_upload_window_minutes' then int4range(15, 1440, '[]')
    when 'retention_closed_days'          then int4range(90, 3650, '[]')
    else int4range(1, 3650, '[]')
  end
$$;
revoke all on function app.setting_range(text) from public;

-- Bring any stored value that is already outside into its range.
update public.app_settings s
set value = to_jsonb(least(greatest((s.value #>> '{}')::integer, lower(app.setting_range(s.key))),
                           upper(app.setting_range(s.key)) - 1)),
    updated_at = now()
where not (s.value #>> '{}')::integer <@ app.setting_range(s.key);

create or replace function public.admin_update_setting(p_key text, p_value integer)
returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform app.require_role(array['student_admin', 'super_admin']::public.admin_role[]);
  select value into old from public.app_settings where key = p_key for update;
  if not found then
    raise exception 'unknown setting' using errcode = 'P0002';
  end if;
  if p_value is null or not p_value <@ app.setting_range(p_key) then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  update public.app_settings set value = to_jsonb(p_value), updated_by = (select auth.uid()), updated_at = now()
  where key = p_key;
  perform app.audit('settings.update', null, jsonb_build_object('key', p_key, 'from', old, 'to', p_value));
end $$;
