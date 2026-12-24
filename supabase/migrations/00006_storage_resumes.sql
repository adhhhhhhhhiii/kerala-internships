-- =====================================================================
-- 00006_storage_resumes.sql
-- Private bucket for student resumes.
--   write : only inside the caller's own folder  "<uid>/resume.pdf"
--   read  : the owner, OR a company the student applied to
-- The bucket is private, so every read goes through a short-lived
-- signed URL minted by a server action.
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

-- Helper: does the current user own this object's folder?
create or replace function public.owns_resume_path(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_path is not null
     and split_part(p_path, '/', 1) = auth.uid()::text;
$$;

-- Write: own folder only, PDFs only, max 5 MB (5242880 bytes).
-- NOTE: storage-api no longer has a `mimetype` column on storage.objects;
-- the content type lives in `metadata ->> 'mimetype'` (verified against
-- storage-api v1.112 / Supabase local stack).
create policy "resumes_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and metadata ->> 'mimetype' = 'application/pdf'
    and coalesce((metadata ->> 'size')::bigint, 0) <= 5242880
  );

-- Read: the student who owns the file...
create policy "resumes_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ...or a company the student has applied to. `name` equals the
-- resume_path snapshotted on the application row.
create policy "resumes_select_applying_company"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and exists (
      select 1 from public.applications a
      where a.resume_path = name
        and public.owns_internship(a.internship_id)
    )
  );

-- Replace / remove: own folder only.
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
  );

create policy "resumes_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
