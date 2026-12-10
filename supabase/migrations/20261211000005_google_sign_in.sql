-- OFF CAMPUS — 0005: admins sign in with Google instead of TOTP
--
-- Decision (owner, 2026-12-11): the admin team does not use authenticator
-- apps, so the panel signs in with Google only. The second factor is replaced
-- by two checks that stay in the database:
--   * allow-list: only users with an ACTIVE admin_profiles row get anything,
--     and only a super_admin can add one (public sign-ups are disabled);
--   * the session must come from an OAuth sign-in (JWT "amr" method "oauth").
--     A password or magic-link session of the same account gets nothing, so
--     knowing an old temporary password is not enough.
-- Admins should turn on 2-Step Verification in their own Google account.

create function app.session_is_oauth() returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from jsonb_array_elements(coalesce((select auth.jwt()) -> 'amr', '[]'::jsonb)) as m(entry)
    where m.entry ->> 'method' = 'oauth'
  )
$$;

-- Role of the caller, or NULL when not an active admin signed in with Google.
create or replace function app.current_admin_role() returns public.admin_role
language sql stable security definer set search_path = '' as $$
  select p.role
  from public.admin_profiles p
  where p.user_id = (select auth.uid())
    and p.active
    and app.session_is_oauth()
$$;

-- Same shape as before; "oauth" replaces "mfa".
create or replace function public.admin_whoami()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', p.user_id, 'role', p.role, 'active', p.active,
    'display_name', p.display_name, 'oauth', app.session_is_oauth())
  from public.admin_profiles p
  where p.user_id = (select auth.uid())
$$;

drop function app.session_is_mfa();

grant execute on function app.session_is_oauth() to authenticated, service_role;
