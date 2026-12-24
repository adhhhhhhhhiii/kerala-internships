-- =====================================================================
-- 00005_applications.sql
-- A student applies to an internship; the company moves the status
-- through: applied -> shortlisted -> rejected / selected.
-- The resume is SNAPSHOT at apply time so the company always sees the
-- document that was actually submitted.
-- =====================================================================

create table public.applications (
  id               uuid primary key default gen_random_uuid(),
  internship_id    uuid not null references public.internships (id) on delete cascade,
  student_user_id  uuid not null references public.students (user_id) on delete cascade,
  resume_path      text not null,
  resume_name      text not null,
  status           text not null default 'applied'
                     check (status in ('applied', 'shortlisted', 'rejected', 'selected')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (internship_id, student_user_id)   -- one application per student per post
);

create index applications_student_idx on public.applications (student_user_id);
create index applications_internship_idx on public.applications (internship_id);

-- ---------------------------------------------------------------------
-- Helpers (SECURITY DEFINER — avoids RLS recursion inside policies)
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
    where i.id = p_internship_id and c.owner_user_id = auth.uid()
  );
$$;

-- Can the current user apply to this post? Open + approved company +
-- the caller is a student who already has a resume on file.
create or replace function public.can_apply(p_internship_id uuid)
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
      and i.status = 'open'
      and c.status = 'approved'
  )
  and public.has_resume()
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
  );
$$;

-- Company visibility of a student's row: only if they applied to us.
create or replace function public.applied_to_my_company(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    where a.student_user_id = p_student_id
      and public.owns_internship(a.internship_id)
  );
$$;

-- ---------------------------------------------------------------------
-- Only `status` may change after creation: who applied, for which post
-- and with which resume are frozen. (RLS WITH CHECK cannot reference
-- the old row, so a trigger does it. SQL editor has no auth.uid().)
-- ---------------------------------------------------------------------
create or replace function public.protect_application_immutable()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if new.internship_id is distinct from old.internship_id
       or new.student_user_id is distinct from old.student_user_id
       or new.resume_path is distinct from old.resume_path
       or new.resume_name is distinct from old.resume_name
       or new.created_at is distinct from old.created_at then
      raise exception 'applications may only have their status changed';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger protect_application_immutable
  before update on public.applications
  for each row execute function public.protect_application_immutable();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.applications enable row level security;

create policy "applications_select_own_student"
  on public.applications for select
  using (student_user_id = auth.uid() or public.is_admin());

create policy "applications_select_own_internship_company"
  on public.applications for select
  using (public.owns_internship(internship_id));

-- Student applies for themselves, as 'applied', to a post they may
-- apply to. The UNIQUE constraint + ON CONFLICT handle double-clicks.
create policy "applications_insert_own"
  on public.applications for insert
  with check (
    student_user_id = auth.uid()
    and status = 'applied'
    and public.can_apply(internship_id)
  );

-- The owning company moves applicants through the pipeline.
create policy "applications_update_company"
  on public.applications for update
  using (public.owns_internship(internship_id))
  with check (public.owns_internship(internship_id));

-- Companies can read the student rows of their applicants.
create policy "students_select_applicants_of_mine"
  on public.students for select
  using (public.applied_to_my_company(user_id));
