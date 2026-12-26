-- OFF CAMPUS — 0011: administrators do the same as the super admin, except
-- managing administrators (owner's decision, 2026-12-25).
--
-- student_admin can now also read contact e-mails (still audited), revoke
-- tracking codes and change settings. Accounts, roles and the change history,
-- which is how administrators are supervised, stay with super_admin.
-- Only the role list changes in each function.
-- Do not run it again once 0014 is applied: it would undo it.

create or replace function public.admin_get_contact(p_report_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.report_contacts;
begin
  perform app.require_role(array['student_admin', 'super_admin']::public.admin_role[]);
  select * into c from public.report_contacts where report_id = p_report_id;
  if not found then
    return null;
  end if;
  perform app.audit('contact.view', p_report_id);
  return jsonb_build_object('contact_type', c.contact_type, 'encrypted_value', c.encrypted_contact_value);
end $$;

create or replace function public.admin_revoke_tracking(p_report_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_role(array['student_admin', 'super_admin']::public.admin_role[]);
  update public.report_tracking set revoked_at = now()
  where report_id = p_report_id and revoked_at is null;
  perform app.audit('tracking.revoke', p_report_id);
end $$;

create or replace function public.admin_update_setting(p_key text, p_value integer)
returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform app.require_role(array['student_admin', 'super_admin']::public.admin_role[]);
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

-- Nobody has direct access to this table; the policy is a second barrier.
alter policy contacts_senior_read on public.report_contacts
  using (app.has_role(array['student_admin', 'super_admin']::public.admin_role[]));
