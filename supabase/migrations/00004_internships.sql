-- =====================================================================
-- 00004_internships.sql
-- Internship posts. Public visibility rule used everywhere:
--   internships.status = 'open' AND companies.status = 'approved'
-- =====================================================================

create table public.internships (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  title          text not null check (char_length(title) between 3 and 140),
  description    text not null check (char_length(description) between 20 and 10000),
  skills         text not null default '' check (char_length(skills) <= 500),
  district       text not null check (char_length(district) between 1 and 80),
  tech_park      text check (tech_park is null or char_length(tech_park) between 1 and 80),
  mode           text not null check (mode in ('onsite', 'remote', 'hybrid')),
  duration_weeks int not null check (duration_weeks between 1 and 52),
  payment_type   text not null check (payment_type in ('stipend', 'free', 'student_pays')),
  amount         numeric(10, 2),
  apply_by       date,
  status         text not null default 'open' check (status in ('open', 'closed')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- 'free' posts carry NO amount; the other two must state one (> 0).
  constraint amount_required_if_paid
    check (
      (payment_type = 'free' and amount is null)
      or (payment_type in ('stipend', 'student_pays')
          and amount is not null and amount > 0)
    )
);

create index internships_company_idx on public.internships (company_id);
create index internships_public_idx on public.internships (status, district, mode, payment_type);

create trigger touch_updated_at
  before update on public.internships
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.internships enable row level security;

-- Public: only open posts of approved companies.
create policy "internships_select_public"
  on public.internships for select
  using (
    status = 'open'
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.status = 'approved'
    )
  );

-- Owner: see (and manage) all of their own posts, open or closed.
create policy "internships_select_own"
  on public.internships for select
  using (public.owns_company(company_id));

create policy "internships_insert_own_company"
  on public.internships for insert
  with check (public.owns_company(company_id));

create policy "internships_update_own_company"
  on public.internships for update
  using (public.owns_company(company_id))
  with check (public.owns_company(company_id));

create policy "internships_delete_own_company"
  on public.internships for delete
  using (public.owns_company(company_id));
