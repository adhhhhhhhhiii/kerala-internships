-- =====================================================================
-- 00001_profiles.sql
-- One row per auth user, created automatically by a trigger on signup.
-- The `role` column is the single source of truth for authorisation:
--   'student' | 'company' | 'admin'
-- 'admin' can ONLY be written by direct SQL (the seed script) — never
-- through the API, see the protect_profile trigger below.
-- =====================================================================

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('student', 'company', 'admin')),
  full_name  text not null check (char_length(full_name) between 1 and 120),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- SECURITY DEFINER helper: "is the current user an admin?".
-- SECURITY DEFINER so that policies can call it without RLS recursing
-- back into the profiles table they are protecting.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- Create a profile row whenever a new auth user signs up.
-- The role comes from signup metadata but is SANITISED here: clients can
-- send whatever they like in metadata, so only 'company' is honoured —
-- anything else (including 'admin') becomes 'student'.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'company'
         then 'company'
         else 'student'
    end,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'User'), 120)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Lock the role column against API-side changes. RLS policies cannot
-- restrict *columns*, so a trigger does it: any UPDATE that arrives with
-- a request JWT (auth.uid() present) may not change the role. The SQL
-- editor has no auth.uid(), so the admin seed script still works.
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role then
    raise exception 'profiles.role cannot be changed';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles_select_admin"
  on public.profiles for select
  using (public.is_admin());

-- No INSERT policy on purpose: rows are created only by the trigger
-- above (security definer). Users can update their own row, but the
-- protect_profile_role trigger keeps `role` frozen.
create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());
