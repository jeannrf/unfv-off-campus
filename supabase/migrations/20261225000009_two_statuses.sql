-- OFF CAMPUS — 0009: two case statuses
--
-- Decision (owner, 2026-12-25): fewer steps for the admin team.
--   UNDER_REVIEW → «En revisión»: where every report starts
--   RESOLVED     → «Revisado»: the team finished with it (it can be reopened)
-- RECEIVED and CLOSED stay in the enum because old history rows use them, but
-- no report can reach them any more. Nothing is deleted. Safe to run twice.

alter table public.reports alter column status set default 'UNDER_REVIEW';

-- Without this pause every report would look updated today, and its retention
-- period would start again.
alter table public.reports disable trigger reports_touch;
update public.reports set status = 'UNDER_REVIEW' where status = 'RECEIVED';
update public.reports set status = 'RESOLVED' where status = 'CLOSED';
alter table public.reports enable trigger reports_touch;

-- As before, finishing or reopening a case is not for student_admin.
create or replace function app.transition_allowed(p_role public.admin_role, p_from public.report_status, p_to public.report_status)
returns boolean language sql immutable set search_path = '' as $$
  select p_role in ('institutional_admin', 'super_admin') and (p_from, p_to) in (
    ('UNDER_REVIEW'::public.report_status, 'RESOLVED'::public.report_status),
    ('RESOLVED'::public.report_status,     'UNDER_REVIEW'::public.report_status))
$$;

-- Check: should show only UNDER_REVIEW and RESOLVED.
select status, count(*) as reportes from public.reports group by status;
