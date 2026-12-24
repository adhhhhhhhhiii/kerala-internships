-- =====================================================================
-- 00002_companies.sql
-- Company profiles created by company-role users. A new company is
-- 'pending' until an admin approves it; only 'approved' companies are
-- visible to the public and only their internship posts are public.
-- =====================================================================

create table public.companies (
  id               uuid primary key default gen_random_uuid(),
  owner_user_id    uuid not null unique references public.profiles (id) on delete cascade,
  name             text not null check (char_length(name) between 2 and 120),
  description      text not null check (char_length(description) between 10 and 5000),
  website          text check (website is null or website ~* '^https?://'),
  district         text not null check (char_length(district) between 1 and 80),
  tech_park        text check (tech_park is null or char_length(tech_park) between 1 and 80),
  status           text not null default 'pending'
                     check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at       timestamptz not null default now()
);

create index companies_status_idx on public.companies (status);

-- ---------------------------------------------------------------------
-- Helper: does the current user own this company?
-- (SECURITY DEFINER — see 00001 for why)
-- ---------------------------------------------------------------------
create or replace function public.owns_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.companies
    where id = p_company_id and owner_user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- A company user may create exactly one company, always as 'pending'.
-- status / owner_user_id / rejection_reason are locked by trigger so a
-- company can never approve itself. Admins (and direct SQL) are exempt —
-- that is how the approve/reject action works.
-- ---------------------------------------------------------------------
create or replace function public.protect_company_immutable()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.owner_user_id is distinct from old.owner_user_id
       or new.status is distinct from old.status
       or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'company owner/status cannot be changed by this user';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_company_immutable
  before update on public.companies
  for each row execute function public.protect_company_immutable();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.companies enable row level security;

create policy "companies_select_public"
  on public.companies for select
  using (status = 'approved' or owner_user_id = auth.uid() or public.is_admin());

create policy "companies_insert_own_pending"
  on public.companies for insert
  with check (
    owner_user_id = auth.uid()
    and status = 'pending'
    and rejection_reason is null
  );

create policy "companies_update_own"
  on public.companies for update
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

create policy "companies_update_admin"
  on public.companies for update
  using (public.is_admin())
  with check (public.is_admin());

-- No DELETE policy: companies are not deletable through the API in v1.
