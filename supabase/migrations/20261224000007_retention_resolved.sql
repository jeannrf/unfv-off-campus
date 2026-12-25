-- OFF CAMPUS — 0007: retention also covers RESOLVED reports
--
-- Since 0006 a case ends either as RESOLVED («Atendido») or CLOSED
-- («Cerrado»), but the purge only looked at CLOSED, so handled reports were
-- kept forever. Both endings now expire after retention_closed_days, counted
-- from the last status change (the only thing that touches updated_at). A
-- reopened case goes back to UNDER_REVIEW and is never purged while open.
--
-- Same signature, so CREATE OR REPLACE keeps the service_role-only grant.

create or replace function public.purge_expired_reports()
returns table (storage_path text) language plpgsql security definer set search_path = '' as $$
declare
  v_days integer := app.setting_int('retention_closed_days', 730);
begin
  return query
    with doomed as (
      select r.id from public.reports r
      where r.status in ('RESOLVED', 'CLOSED')
        and r.updated_at < now() - make_interval(days => v_days)
    ), paths as (
      select e.storage_path from public.evidence e where e.report_id in (select id from doomed)
    ), del as (
      delete from public.reports r where r.id in (select id from doomed) returning r.id
    )
    select p.storage_path from paths p;
  insert into public.access_audit (admin_id, report_id, action, metadata)
  values (null, null, 'retention.purge', jsonb_build_object('retention_days', v_days));
end $$;
