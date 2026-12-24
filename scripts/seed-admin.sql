-- =====================================================================
-- seed-admin.sql
-- Run this ONCE in the Supabase SQL Editor after registering your own
-- admin account through the app (sign up as a Student first).
--
-- There is deliberately no "make me admin" endpoint anywhere in the
-- app: admin can only be granted from here, by direct SQL.
-- =====================================================================

update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'you@example.com'   -- <-- change to your signup email
)
and role <> 'admin';

-- Verify:
select u.email, p.role
from public.profiles p
join auth.users u on u.id = p.id
order by p.created_at;
