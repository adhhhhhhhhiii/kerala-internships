-- =====================================================================
-- 00010_ads.sql
-- Sponsored advertising.
--
--   ads       one row per creative: who it is for, the image, one line
--             of copy, where it may appear, its flight dates and a
--             manual on/off switch.
--   ad_events append-only view/click telemetry.
--
-- Public reads are restricted to ads that are BOTH switched on and
-- inside their date window, so a paused or expired ad disappears for
-- everyone including cached pages. Everything else is admin-only.
--
-- Telemetry has no public insert at all: writes go through
-- public.record_ad_event(), a SECURITY DEFINER function that refuses
-- unknown kinds, refuses ads that are not currently running, and
-- collapses repeats inside a per-kind window. That is what makes the
-- "ignore obvious repeats" rule hold even when someone calls PostgREST
-- directly instead of going through /api/ads/track.
-- =====================================================================

create table public.ads (
  id           uuid primary key default gen_random_uuid(),
  sponsor_name text not null check (char_length(sponsor_name) between 2 and 120),
  -- Object path inside the public `ads` bucket; the public URL is
  -- built from it at render time.
  image_path   text not null check (char_length(image_path) between 1 and 400),
  -- One line of ad copy, so no newlines are ever stored.
  text         text not null check (char_length(text) between 1 and 160),
  link_type    text not null check (link_type in ('website', 'whatsapp')),
  -- website -> full http(s) URL; whatsapp -> digits only, rendered as
  -- https://wa.me/<digits>. Checked again in the server action.
  link         text not null check (char_length(link) between 1 and 300),
  placement    text not null
                 check (placement in ('home_banner', 'search_banner', 'search_card')),
  starts_on    date not null,
  ends_on      date not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint ad_dates_in_order check (ends_on >= starts_on)
);

-- The public read policy filters on placement, so index it there.
create index ads_public_idx on public.ads (placement, active, starts_on, ends_on);

create trigger touch_updated_at
  before update on public.ads
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.ads enable row level security;

-- Anyone (anon included): only ads that are switched on AND running
-- today. Policies for the same command are OR-ed, so admins get this
-- plus the admin policy below and therefore see inactive rows too.
create policy "ads_select_public"
  on public.ads for select
  to anon, authenticated
  using (active and now()::date between starts_on and ends_on);

create policy "ads_select_admin"
  on public.ads for select
  to authenticated
  using (public.is_admin());

create policy "ads_insert_admin"
  on public.ads for insert
  to authenticated
  with check (public.is_admin());

create policy "ads_update_admin"
  on public.ads for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "ads_delete_admin"
  on public.ads for delete
  to authenticated
  using (public.is_admin());

-- =====================================================================
-- Telemetry
-- =====================================================================
create table public.ad_events (
  id           uuid primary key default gen_random_uuid(),
  ad_id        uuid not null references public.ads (id) on delete cascade,
  kind         text not null check (kind in ('view', 'click')),
  -- SHA-256 of a salted, anonymous browser id. Never a raw IP or any
  -- other identifier; it exists purely to recognise a repeat.
  visitor_hash text not null check (char_length(visitor_hash) between 1 and 128),
  created_at   timestamptz not null default now()
);

-- Serves both the dedupe lookup (leading columns) and per-ad totals.
create index ad_events_dedupe_idx
  on public.ad_events (ad_id, kind, visitor_hash, created_at desc);
create index ad_events_ad_idx on public.ad_events (ad_id, kind);

alter table public.ad_events enable row level security;

-- Deliberately NO insert policy: anon and authenticated cannot write
-- events directly. The only writer is record_ad_event() below.
-- Deliberately NO public select either: counts are admin-only.
create policy "ad_events_select_admin"
  on public.ad_events for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- Impression / click ingestion.
--
-- SECURITY DEFINER so it can write despite the missing insert policy;
-- it runs as the migration role, which owns these tables. Input is
-- validated here rather than trusted from the caller, and the whole
-- body is a no-op unless the ad is currently active — so an id from a
-- stale page can never be tracked.
-- ---------------------------------------------------------------------
create or replace function public.record_ad_event(
  p_ad_id uuid,
  p_kind text,
  p_visitor text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window interval;
begin
  if p_ad_id is null or p_kind not in ('view', 'click') then
    return false;
  end if;

  if p_visitor is null
     or char_length(p_visitor) < 1
     or char_length(p_visitor) > 128 then
    return false;
  end if;

  if not exists (
    select 1
    from public.ads a
    where a.id = p_ad_id
      and a.active
      and now()::date between a.starts_on and a.ends_on
  ) then
    return false;
  end if;

  -- Views are cheap and reload-prone, so they are collapsed over a
  -- longer window than clicks.
  v_window := case
                when p_kind = 'view' then interval '30 minutes'
                else interval '5 minutes'
              end;

  if exists (
    select 1
    from public.ad_events e
    where e.ad_id = p_ad_id
      and e.kind = p_kind
      and e.visitor_hash = p_visitor
      and e.created_at > now() - v_window
  ) then
    return false;
  end if;

  insert into public.ad_events (ad_id, kind, visitor_hash)
  values (p_ad_id, p_kind, p_visitor);

  return true;
end;
$$;

-- EXECUTE is granted to PUBLIC by default; make the surface explicit.
revoke execute on function public.record_ad_event(uuid, text, text) from public;
grant execute on function public.record_ad_event(uuid, text, text)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Per-ad totals for the admin table.
--
-- SECURITY INVOKER on purpose: RLS on ad_events still applies, so anon
-- gets zero rows back without needing a guard clause of its own, and
-- admins pass their own read policy.
-- ---------------------------------------------------------------------
create or replace function public.ad_stats()
returns table (ad_id uuid, views bigint, clicks bigint)
language sql
stable
set search_path = public
as $$
  select e.ad_id,
         count(*) filter (where e.kind = 'view')  as views,
         count(*) filter (where e.kind = 'click') as clicks
  from public.ad_events e
  group by e.ad_id;
$$;

revoke execute on function public.ad_stats() from public;
grant execute on function public.ad_stats() to authenticated, service_role;

-- =====================================================================
-- Image storage
--
-- Public bucket: ad creatives are meant to be seen by everyone, and a
-- signed URL would break the static home page's caching. Writes stay
-- admin-only and are gated on type and size in the policy itself, so
-- even a hand-crafted request cannot store a non-image or a huge file.
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('ads', 'ads', true)
on conflict (id) do nothing;

create policy "ads_objects_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'ads'
    and public.is_admin()
    and metadata ->> 'mimetype' in ('image/png', 'image/jpeg', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 1048576
  );

create policy "ads_objects_update_admin"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'ads' and public.is_admin())
  with check (
    bucket_id = 'ads'
    and public.is_admin()
    and metadata ->> 'mimetype' in ('image/png', 'image/jpeg', 'image/webp')
    and coalesce((metadata ->> 'size')::bigint, 0) <= 1048576
  );

create policy "ads_objects_delete_admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'ads' and public.is_admin());

create policy "ads_objects_select_public"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'ads');
