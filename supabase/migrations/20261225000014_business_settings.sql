-- OFF CAMPUS — 0014: the settings page holds the team's rules, not technical
-- values (owner's decision, 2026-12-25), and only super_admin changes them:
--   intake_open / intake_message  receive reports, or pause with a notice
--   review_days                   days without news before a report is "late"
--   retention_closed_days         as before
-- Upload limits and the tracking code lifetime stay in the table, because
-- other functions read them, but are fixed: no function changes them.
-- Mirrors SETTING_LIMITS and intakeSchema in src/lib/validation.ts.

insert into public.app_settings (key, value) values
  ('intake_open',    'true'::jsonb),
  ('intake_message', '""'::jsonb),
  ('review_days',    '7'::jsonb)
on conflict (key) do nothing;

update public.app_settings s set value = f.value, updated_at = now()
from (values ('evidence_max_files', '5'::jsonb), ('evidence_max_mb', '4'::jsonb),
             ('evidence_upload_window_minutes', '60'::jsonb), ('tracking_token_days', '365'::jsonb)) as f (key, value)
where s.key = f.key and s.value <> f.value;

-- Null for a key that cannot be changed.
create or replace function app.setting_range(p_key text)
returns int4range language sql immutable set search_path = '' as $$
  select case p_key
    when 'review_days'           then int4range(1, 90, '[]')
    when 'retention_closed_days' then int4range(90, 3650, '[]')
  end
$$;
revoke all on function app.setting_range(text) from public;

create or replace function public.admin_update_setting(p_key text, p_value integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old jsonb;
  allowed int4range := app.setting_range(p_key);
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  select value into old from public.app_settings where key = p_key for update;
  if not found or allowed is null then
    raise exception 'unknown setting' using errcode = 'P0002';
  end if;
  if p_value is null or not p_value <@ allowed then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  update public.app_settings set value = to_jsonb(p_value), updated_by = (select auth.uid()), updated_at = now()
  where key = p_key;
  perform app.audit('settings.update', null, jsonb_build_object('key', p_key, 'from', old, 'to', p_value));
end $$;

-- Opens or pauses the public form. The server checks it before each report.
create or replace function public.admin_set_intake(p_open boolean, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old jsonb;
  v_message text := btrim(coalesce(p_message, ''));
begin
  perform app.require_role(array['super_admin']::public.admin_role[]);
  if p_open is null or char_length(v_message) > 300 then
    raise exception 'value out of range' using errcode = '22023';
  end if;
  select value into old from public.app_settings where key = 'intake_open' for update;
  update public.app_settings set value = to_jsonb(p_open), updated_by = (select auth.uid()), updated_at = now()
  where key = 'intake_open';
  update public.app_settings set value = to_jsonb(v_message), updated_by = (select auth.uid()), updated_at = now()
  where key = 'intake_message';
  perform app.audit('settings.update', null, jsonb_build_object('key', 'intake_open', 'from', old, 'to', p_open));
end $$;
revoke all on function public.admin_set_intake(boolean, text) from public, anon;
grant execute on function public.admin_set_intake(boolean, text) to authenticated;
