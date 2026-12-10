-- OFF CAMPUS — 0006: four case statuses, no referral
--
-- Decision (owner, 2026-12-11): the admin team talks to the authorities
-- themselves, outside the platform, so a case only needs:
--   RECEIVED      → just arrived
--   UNDER_REVIEW  → someone is looking into it
--   RESOLVED      → shown as «Atendido»: it was a real case and it was handled
--   CLOSED        → nothing more can be done (no evidence, out of scope, …)
-- NEEDS_INFORMATION is dropped (an anonymous reporter cannot answer, so the
-- case would stall) and so is REFERRED together with admin_refer().
-- Existing rows in those two states go back to UNDER_REVIEW. Old history rows
-- keep action 'referral' and their referred_to text as written.

alter type public.report_status rename to report_status_old;
create type public.report_status as enum ('RECEIVED', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED');

drop function public.admin_refer(uuid, text, text, text);
drop function public.admin_change_status(uuid, public.report_status_old, text, text);
drop function app.transition_allowed(public.admin_role, public.report_status_old, public.report_status_old);

create function app.map_old_status(s public.report_status_old) returns public.report_status
language sql immutable set search_path = '' as $$
  select (case s::text
            when 'NEEDS_INFORMATION' then 'UNDER_REVIEW'
            when 'REFERRED' then 'UNDER_REVIEW'
            else s::text
          end)::public.report_status
$$;

alter table public.reports alter column status drop default;
alter table public.reports
  alter column status type public.report_status using app.map_old_status(status);
alter table public.reports alter column status set default 'RECEIVED';

-- ALTER TABLE does not fire the append-only row triggers on report_history.
alter table public.report_history
  alter column previous_status type public.report_status using app.map_old_status(previous_status),
  alter column new_status      type public.report_status using app.map_old_status(new_status);

drop function app.map_old_status(public.report_status_old);
drop type public.report_status_old;

-- student_admin may only move a new case into review; resolving and closing
-- belong to institutional staff and the super admin.
create function app.transition_allowed(p_role public.admin_role, p_from public.report_status, p_to public.report_status)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when p_from = p_to then false
    when p_role = 'student_admin' then (p_from, p_to) in (
      ('RECEIVED'::public.report_status,     'UNDER_REVIEW'::public.report_status))
    else (p_from, p_to) in (
      ('RECEIVED'::public.report_status,     'UNDER_REVIEW'::public.report_status),
      ('RECEIVED'::public.report_status,     'CLOSED'::public.report_status),
      ('UNDER_REVIEW'::public.report_status, 'RESOLVED'::public.report_status),
      ('UNDER_REVIEW'::public.report_status, 'CLOSED'::public.report_status),
      ('RESOLVED'::public.report_status,     'CLOSED'::public.report_status),
      ('RESOLVED'::public.report_status,     'UNDER_REVIEW'::public.report_status),
      ('CLOSED'::public.report_status,       'UNDER_REVIEW'::public.report_status))
  end
$$;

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

revoke all on function public.admin_change_status(uuid, public.report_status, text, text) from public, anon;
grant execute on function public.admin_change_status(uuid, public.report_status, text, text) to authenticated;
grant execute on function app.transition_allowed(public.admin_role, public.report_status, public.report_status) to authenticated, service_role;
