-- =====================================================================
-- 00003_students.sql
-- Student profile data (1:1 with profiles where role = 'student'),
-- including the pointer to the private resume in storage.
-- =====================================================================

create table public.students (
  user_id         uuid primary key references public.profiles (id) on delete cascade,
  college         text check (college is null or char_length(college) between 1 and 160),
  course          text check (course is null or char_length(course) between 1 and 120),
  graduation_year int check (graduation_year is null or graduation_year between 2024 and 2040),
  district        text check (district is null or char_length(district) between 1 and 80),
  bio             text check (bio is null or char_length(bio) <= 2000),
  skills          text check (skills is null or char_length(skills) <= 500),
  resume_path     text,   -- storage path, e.g. "<uid>/resume.pdf"
  resume_name     text,   -- original filename, for display
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Helper: does the current user have a student row with a resume?
-- (Used by the apply policy — "you must have a resume to apply".)
-- ---------------------------------------------------------------------
create or replace function public.has_resume()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students
    where user_id = auth.uid() and resume_path is not null
  );
$$;

-- ---------------------------------------------------------------------
-- A company user may read a student's row only if that student has
-- applied to one of the company's internships. That helper
-- (applied_to_my_company) lives in 00005_applications.sql because it
-- needs the applications table to exist first.
-- ---------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger touch_updated_at
  before update on public.students
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.students enable row level security;

create policy "students_select_own"
  on public.students for select
  using (user_id = auth.uid() or public.is_admin());

-- The "companies can read applicants" policy is added in
-- 00005_applications.sql, once the applications table exists.

create policy "students_insert_own"
  on public.students for insert
  with check (user_id = auth.uid());

create policy "students_update_own"
  on public.students for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
