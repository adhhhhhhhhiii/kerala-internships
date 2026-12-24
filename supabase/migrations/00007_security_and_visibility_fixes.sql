-- =====================================================================
-- 00007_security_and_visibility_fixes.sql
-- Hardening + visibility fixes found in the code review:
--
--   H1  companies could not read an applicant's name (profiles RLS is
--       own/admin only) -> the applicants page crashed on null embeds.
--   H2  students lost sight of a post the moment it closed (or its
--       company was rejected) -> their applications page crashed.
--   F1  resume_path was attacker-writable and was the key used for
--       cross-user resume reads; owns_resume_path() existed but no
--       policy ever called it.
--   F2  rejecting a company revoked nothing: owns_internship() ignored
--       companies.status, so a rejected company kept reading applicant
--       rows and resumes forever.
--   F3  the storage UPDATE policy dropped the PDF/size checks that the
--       INSERT policy enforces.
--   F4  the companies INSERT policy never checked the caller's role.
-- =====================================================================

-- ---------------------------------------------------------------------
-- F4 helper: is the current user a company-role user?
-- ---------------------------------------------------------------------
create or replace function public.is_company()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'company'
  );
$$;

-- ---------------------------------------------------------------------
-- F2: a company only "owns" its internships for access purposes while
-- it is approved. Used by the company-side read/update policies for
-- applications, applicant rows and resume objects — so rejecting a
-- company now revokes all of them. (The company can still see its own
-- posts on the dashboard: that goes through owns_company(), unchanged.)
-- ---------------------------------------------------------------------
create or replace function public.owns_internship(p_internship_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.internships i
    join public.companies c on c.id = i.company_id
    where i.id = p_internship_id
      and c.owner_user_id = auth.uid()
      and c.status = 'approved'
  );
$$;

-- ---------------------------------------------------------------------
-- F1: has_resume() must mean "a file actually exists", not just a
-- non-null pointer — otherwise a student can set resume_path to any
-- text and apply without ever uploading anything. storage.objects is
-- read as the function owner (security definer), so RLS on the bucket
-- does not hide the row from this check.
-- ---------------------------------------------------------------------
create or replace function public.has_resume()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.user_id = auth.uid()
      and s.resume_path is not null
      and exists (
        select 1 from storage.objects o
        where o.bucket_id = 'resumes'
          and o.name = s.resume_path
      )
  );
$$;

-- ---------------------------------------------------------------------
-- F1: resume_path must point into the row owner's own storage folder.
-- Blocks both the "apply with no file" spoof (path 'x') and the
-- cross-user pointer ('<victim-uid>/resume.pdf').
-- ---------------------------------------------------------------------
alter table public.students
  add constraint resume_path_own_folder
  check (resume_path is null or split_part(resume_path, '/', 1) = user_id::text);

-- ---------------------------------------------------------------------
-- F1: applications may only snapshot a path inside the applicant's own
-- folder (owns_resume_path() finally gets called by a policy).
-- ---------------------------------------------------------------------
drop policy "applications_insert_own" on public.applications;

create policy "applications_insert_own"
  on public.applications for insert
  with check (
    student_user_id = auth.uid()
    and status = 'applied'
    and public.owns_resume_path(resume_path)
    and public.can_apply(internship_id)
  );

-- ---------------------------------------------------------------------
-- F1 + F2: a company may read a resume object only when it belongs to
-- an application for one of its internships AND that application's
-- path points into the applicant's own folder (so a spoofed pointer
-- can never widen access), and only while the company is approved.
-- ---------------------------------------------------------------------
drop policy "resumes_select_applying_company" on storage.objects;

create policy "resumes_select_applying_company"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and exists (
      select 1 from public.applications a
      where a.resume_path = name
        and split_part(a.resume_path, '/', 1) = a.student_user_id::text
        and public.owns_internship(a.internship_id)
    )
  );

-- ---------------------------------------------------------------------
-- F3: replacing your own resume must stay a PDF of at most 5 MB, the
-- same rules the INSERT policy enforces. (Without this, a raw storage
-- API call could swap the file for HTML and hand companies a signed
-- URL that renders attacker-controlled content.)
-- ---------------------------------------------------------------------
drop policy "resumes_update_own" on storage.objects;

create policy "resumes_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and metadata ->> 'mimetype' = 'application/pdf'
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

-- ---------------------------------------------------------------------
-- F4: only company-role users may create a company row (still always
-- as 'pending' — self-approval stays impossible).
-- ---------------------------------------------------------------------
drop policy "companies_insert_own_pending" on public.companies;

create policy "companies_insert_own_pending"
  on public.companies for insert
  with check (
    owner_user_id = auth.uid()
    and status = 'pending'
    and rejection_reason is null
    and public.is_company()
  );

-- ---------------------------------------------------------------------
-- H1: a company may read the profile (name) of a student who applied
-- to one of its internships. RLS cannot restrict columns, and the
-- applicants page needs the name; applicants are always student-role
-- users (can_apply enforces that), so no other role data is new to
-- them.
-- ---------------------------------------------------------------------
create policy "profiles_select_applicants"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.student_user_id = profiles.id
        and public.owns_internship(a.internship_id)
    )
  );

-- ---------------------------------------------------------------------
-- H2: a student may keep reading a post they applied to, even after it
-- closes — and the company behind it, so the applications page (and
-- the detail page link) keeps rendering instead of crashing.
--
-- The companies half goes through a SECURITY DEFINER helper on purpose:
-- a direct subquery from a companies policy to internships would cycle
-- (internships_select_public -> companies -> internships -> ...) and
-- Postgres would raise "infinite recursion detected in policy".
-- ---------------------------------------------------------------------
create or replace function public.has_applied_to_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.applications a
    join public.internships i on i.id = a.internship_id
    where i.company_id = p_company_id
      and a.student_user_id = auth.uid()
  );
$$;

create policy "internships_select_applied"
  on public.internships for select
  to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.internship_id = internships.id
        and a.student_user_id = auth.uid()
    )
  );

create policy "companies_select_applied_to"
  on public.companies for select
  to authenticated
  using (public.has_applied_to_company(companies.id));
