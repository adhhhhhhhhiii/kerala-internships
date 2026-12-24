-- =====================================================================
-- 00009_deadline_and_search_index.sql
-- Two small fixes found in the full-project audit:
--   1. An internship whose apply_by date has passed is no longer shown
--      publicly and can no longer be applied to (posts with no deadline
--      stay open indefinitely; applicants keep reading their rows via
--      internships_select_applied).
--   2. Trigram indexes make keyword/skill ILIKE searches scale, and a
--      partial index keeps the public feed ordered quickly.
-- =====================================================================

create extension if not exists pg_trgm;

create index if not exists internships_title_trgm_idx
  on public.internships using gin (title gin_trgm_ops);
create index if not exists internships_description_trgm_idx
  on public.internships using gin (description gin_trgm_ops);
create index if not exists internships_skills_trgm_idx
  on public.internships using gin (skills gin_trgm_ops);
create index if not exists internships_public_feed_idx
  on public.internships (created_at desc) where status = 'open';

-- A post with no deadline stays open; otherwise today is the last day.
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
      and (i.apply_by is null or i.apply_by >= current_date)
      and c.status = 'approved'
  )
  and public.has_resume()
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
  );
$$;

drop policy "internships_select_public" on public.internships;

create policy "internships_select_public"
  on public.internships for select
  using (
    status = 'open'
    and (apply_by is null or apply_by >= current_date)
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.status = 'approved'
    )
  );
