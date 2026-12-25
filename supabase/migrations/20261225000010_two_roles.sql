-- OFF CAMPUS — 0010: two admin roles
--
-- Decision (owner, 2026-12-25):
--   student_admin → «Administrador»: reads reports and evidence, marks them reviewed
--   super_admin   → «Superadministrador»: also contact e-mails, tracking codes,
--                   accounts, change history and settings
-- institutional_admin stays in the enum but nobody can have it. Those accounts
-- become student_admin, the role with fewer permissions: they stop seeing
-- contact e-mails unless a super admin promotes them. Safe to run twice.

update public.admin_profiles set role = 'student_admin' where role = 'institutional_admin';
alter table public.admin_profiles drop constraint if exists admin_profiles_two_roles;
alter table public.admin_profiles add constraint admin_profiles_two_roles check (role <> 'institutional_admin');

-- Both roles may finish or reopen a case.
create or replace function app.transition_allowed(p_role public.admin_role, p_from public.report_status, p_to public.report_status)
returns boolean language sql immutable set search_path = '' as $$
  select p_role in ('student_admin', 'super_admin') and (p_from, p_to) in (
    ('UNDER_REVIEW'::public.report_status, 'RESOLVED'::public.report_status),
    ('RESOLVED'::public.report_status,     'UNDER_REVIEW'::public.report_status))
$$;
