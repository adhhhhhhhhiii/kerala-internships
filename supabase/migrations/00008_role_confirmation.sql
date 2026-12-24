-- =====================================================================
-- 00008_role_confirmation.sql
-- One-time role claim for OAuth (Google) signups.
--
-- Email signups always send an explicit `role` in the signup metadata,
-- so they are frozen the moment the row is created. OAuth providers
-- (Google) never send one — the trigger below therefore creates the row
-- as 'student' with role_confirmed = false, and the app sends the user
-- to /choose-role to pick student or company exactly once.
--
-- protect_profile_role() keeps doing its job (RLS cannot restrict
-- columns) but now opens a single, auditable window:
--
--   old.role = 'student' AND old.role_confirmed = false
--       -> may stay 'student' or become 'company', and the claim is consumed
--   everything else -> unchanged: frozen, 'admin' stays unreachable
-- =====================================================================

alter table public.profiles
  add column role_confirmed boolean not null default true;

-- Adding it with `default true` backfills every pre-existing row in the
-- same statement — all of them picked a role at signup, so nothing
-- needs a follow-up UPDATE.

-- ---------------------------------------------------------------------
-- Create a profile row whenever a new auth user signs up.
-- The role comes from signup metadata but is SANITISED here: clients can
-- send whatever they like in metadata, so only 'company' is honoured —
-- anything else (including 'admin') becomes 'student'.
--
-- role_confirmed is true only when the signup actually carried a role.
-- Google/OAuth signups carry none, so they start unconfirmed and must
-- claim a role once through /choose-role.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, role_confirmed)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'company'
         then 'company'
         else 'student'
    end,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'User'), 120),
    -- jsonb_exists() instead of the `?` operator: unambiguous inside
    -- a PL/pgSQL body and null-safe if metadata is ever absent.
    jsonb_exists(coalesce(new.raw_user_meta_data, '{}'::jsonb), 'role')
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Lock the role column against API-side changes. RLS policies cannot
-- restrict *columns*, so a trigger does it: any UPDATE that arrives with
-- a request JWT (auth.uid() present) may not change the role — except
-- for the single unconfirmed claim described above. The SQL editor has
-- no auth.uid(), so the admin seed script still works.
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  -- The one-time claim window: choosing 'student' leaves role unchanged,
  -- so this must be checked BEFORE the "role cannot change" guard.
  if old.role = 'student' and old.role_confirmed = false then
    if new.role in ('student', 'company') then
      new.role_confirmed := true;
      return new;
    end if;
    raise exception 'profiles.role cannot be changed';
  end if;

  if new.role is distinct from old.role then
    raise exception 'profiles.role cannot be changed';
  end if;

  -- role may stay as-is, but the confirmation flag itself is not
  -- client-writable: only the claim above may flip it.
  if new.role_confirmed is distinct from old.role_confirmed then
    raise exception 'profiles.role_confirmed cannot be changed';
  end if;

  return new;
end;
$$;
