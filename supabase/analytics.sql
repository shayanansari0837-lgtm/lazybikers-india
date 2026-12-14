-- Lazy Bikers India: anonymous visit analytics (admin → Analytics tab).
-- Run once in Supabase → SQL Editor (paste everything, click Run). Safe to run again.
--
-- What is stored per page view: an anonymous visitor id (the same one used for saved carts),
-- the visit (session) id, the page, the page type, where the visitor came from, and the device type.
-- Not stored: IP address, location or name. Rows older than 90 days are deleted automatically.
-- Only the Owner can read analytics (or, if supabase/team.sql was never run, the single admin account).

/* ---------- 1. Table ---------- */

create table if not exists public.page_views (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  kind         text not null default 'view' check (kind in ('view', 'order')),
  visitor_id   text not null,
  session_id   text not null,
  path         text not null,
  page_type    text not null,
  product_slug text,
  collection   text,
  source       text not null default 'direct',
  device       text not null default 'desktop',
  os           text not null default 'other',
  browser      text not null default 'other',
  order_number text
);

create index if not exists page_views_created_idx on public.page_views (created_at desc);
create index if not exists page_views_visitor_idx on public.page_views (visitor_id, created_at);

-- No read/write rules on purpose: nobody can read or change rows directly.
-- The website adds rows only through log_visit(); the admin reads only through the analytics_* functions.
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

/* ---------- 2. Website: record one page view (or "order placed") ---------- */

create or replace function public.log_visit(p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visitor text := p->>'visitor_id';
  v_session text := p->>'session_id';
  v_kind    text := coalesce(p->>'kind', 'view');
  v_path    text := left(coalesce(p->>'path', '/'), 300);
  v_order   text := nullif(p->>'order_number', '');
begin
  if v_visitor is null or v_visitor !~ '^[a-z0-9]{16,40}$' then return; end if;
  if v_session is null or v_session !~ '^[a-z0-9]{8,40}$' then return; end if;
  if v_kind not in ('view', 'order') or left(v_path, 1) <> '/' then return; end if;

  -- Flood guard: at most 120 records per visitor in 10 minutes.
  if (select count(*) from public.page_views
      where visitor_id = v_visitor and created_at > now() - interval '10 minutes') >= 120 then
    return;
  end if;

  -- An "order" record must name a real order placed in the last hour.
  if v_kind = 'order' then
    if v_order is null or not exists (
      select 1 from public.orders o where o.order_number = v_order and o.created_at > now() - interval '1 hour'
    ) then
      return;
    end if;
  else
    v_order := null;
  end if;

  insert into public.page_views
    (kind, visitor_id, session_id, path, page_type, product_slug, collection, source, device, os, browser, order_number)
  values (
    v_kind, v_visitor, v_session, v_path,
    case when p->>'page_type' in ('home', 'product', 'collection', 'shop', 'checkout', 'track', 'about', 'contact', 'policy', 'other')
         then p->>'page_type' else 'other' end,
    nullif(left(p->>'product_slug', 120), ''),
    nullif(left(p->>'collection', 60), ''),
    coalesce(nullif(left(lower(regexp_replace(coalesce(p->>'source', ''), '[^a-zA-Z0-9._-]', '', 'g')), 40), ''), 'direct'),
    case when p->>'device' in ('mobile', 'tablet', 'desktop') then p->>'device' else 'desktop' end,
    case when p->>'os' in ('android', 'ios', 'windows', 'mac', 'linux', 'chromeos') then p->>'os' else 'other' end,
    case when p->>'browser' in ('chrome', 'safari', 'firefox', 'edge', 'samsung', 'opera') then p->>'browser' else 'other' end,
    v_order
  );

  -- Housekeeping: now and then, forget visits older than 90 days.
  if random() < 0.005 then
    delete from public.page_views where created_at < now() - interval '90 days';
  end if;
end;
$$;

revoke all on function public.log_visit(jsonb) from public;
grant execute on function public.log_visit(jsonb) to anon, authenticated;

/* ---------- 3. Who may read analytics ---------- */

create or replace function public.analytics_allowed()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return false; end if;
  -- Without the team setup (supabase/team.sql) there is a single admin account.
  if to_regclass('public.admin_team') is null then return true; end if;
  return public.is_owner();
end;
$$;

revoke all on function public.analytics_allowed() from public;
grant execute on function public.analytics_allowed() to authenticated;

/* ---------- 4. Admin: summary for a date range ---------- */

create or replace function public.analytics_summary(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.analytics_allowed() then
    raise exception 'Only the owner can see analytics';
  end if;

  with v as (
    select * from public.page_views where created_at >= p_from and created_at < p_to
  ),
  views as (
    select * from v where kind = 'view'
  ),
  prod as (
    -- products with their condition (brand new = has the 'brand-new' tag)
    select slug, name, position('brand-new' in coalesce(tags::text, '')) > 0 as brand_new from public.products
  )
  select jsonb_build_object(
    'visitors', (select count(distinct visitor_id) from views),
    'views',    (select count(*) from views),
    'visits',   (select count(distinct session_id) from views),
    'orders',   (select count(distinct order_number) from v where kind = 'order'),
    'live',     (select count(distinct visitor_id) from public.page_views where created_at > now() - interval '5 minutes'),

    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'visitors', coalesce(x.visitors, 0), 'views', coalesce(x.views, 0)) order by d.day)
      from generate_series((p_from at time zone 'Asia/Kolkata')::date,
                           ((p_to - interval '1 second') at time zone 'Asia/Kolkata')::date,
                           interval '1 day') as d(day)
      left join (
        select (created_at at time zone 'Asia/Kolkata')::date as day, count(distinct visitor_id) as visitors, count(*) as views
        from views group by 1
      ) x on x.day = d.day::date
    ), '[]'::jsonb),

    'top_pages', coalesce((
      select jsonb_agg(t order by t.views desc, t.path) from (
        select path, page_type, count(*) as views, count(distinct visitor_id) as visitors
        from views group by path, page_type order by count(*) desc, path limit 15
      ) t
    ), '[]'::jsonb),

    'top_products', coalesce((
      select jsonb_agg(t order by t.views desc, t.slug) from (
        select w.product_slug as slug, coalesce(p.name, w.product_slug) as name, coalesce(p.brand_new, false) as brand_new,
               count(*) as views, count(distinct w.visitor_id) as visitors
        from views w left join prod p on p.slug = w.product_slug
        where w.product_slug is not null
        group by w.product_slug, p.name, p.brand_new
        order by count(*) desc, w.product_slug limit 10
      ) t
    ), '[]'::jsonb),

    -- Views of the Brand New / Pre-Owned sections plus views of brand new / pre-owned products
    'condition', jsonb_build_object(
      'brand_new', (select count(*) from views w left join prod p on p.slug = w.product_slug
                    where w.collection = 'brand-new' or p.brand_new is true),
      'pre_owned', (select count(*) from views w left join prod p on p.slug = w.product_slug
                    where w.collection = 'pre-owned' or p.brand_new is false)
    ),

    'sources', coalesce((
      select jsonb_agg(t order by t.visits desc, t.source) from (
        select source, count(distinct session_id) as visits, count(distinct visitor_id) as visitors
        from views group by source order by count(distinct session_id) desc, source limit 12
      ) t
    ), '[]'::jsonb),

    'devices', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.name) from (
        select device as name, count(distinct visitor_id) as visitors from views group by device order by 2 desc
      ) t
    ), '[]'::jsonb),

    'os', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.name) from (
        select os as name, count(distinct visitor_id) as visitors from views group by os order by 2 desc
      ) t
    ), '[]'::jsonb),

    'browsers', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.name) from (
        select browser as name, count(distinct visitor_id) as visitors from views group by browser order by 2 desc
      ) t
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.analytics_summary(timestamptz, timestamptz) from public;
grant execute on function public.analytics_summary(timestamptz, timestamptz) to authenticated;

/* ---------- 5. Admin: visitors in a date range (latest first) ---------- */

create or replace function public.analytics_visitors(p_from timestamptz, p_to timestamptz, p_limit int default 50, p_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.analytics_allowed() then
    raise exception 'Only the owner can see analytics';
  end if;

  with v as (
    select * from public.page_views where created_at >= p_from and created_at < p_to
  ),
  agg as (
    select visitor_id,
           count(*) filter (where kind = 'view') as views,
           count(distinct session_id) as visits,
           min(created_at) as first_seen,
           max(created_at) as last_seen,
           (array_agg(source order by created_at))[1] as source,
           (array_agg(device order by created_at desc))[1] as device,
           (array_agg(os order by created_at desc))[1] as os,
           array_remove(array_agg(distinct order_number), null) as orders
    from v group by visitor_id
  )
  select jsonb_build_object(
    'total', (select count(*) from agg),
    'rows', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.last_seen desc) from (
        select a.*,
               -- A name is known only if this visitor placed an order, or typed it at checkout (saved cart).
               coalesce(
                 (select o.customer->>'name' from public.page_views pv
                    join public.orders o on o.order_number = pv.order_number
                   where pv.visitor_id = a.visitor_id and pv.kind = 'order'
                   order by pv.created_at desc limit 1),
                 (select nullif(c.contact->>'name', '') from public.carts c where c.visitor_id = a.visitor_id)
               ) as name,
               exists (select 1 from public.carts c where c.visitor_id = a.visitor_id) as has_cart
        from agg a
        order by a.last_seen desc
        limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
      ) t
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.analytics_visitors(timestamptz, timestamptz, int, int) from public;
grant execute on function public.analytics_visitors(timestamptz, timestamptz, int, int) to authenticated;

/* ---------- 6. Admin: one visitor's journey (last 300 records, oldest first) ---------- */

create or replace function public.analytics_journey(p_visitor text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.analytics_allowed() then
    raise exception 'Only the owner can see analytics';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'at', pv.created_at, 'kind', pv.kind, 'path', pv.path, 'page_type', pv.page_type,
           'product', coalesce(pr.name, pv.product_slug), 'collection', pv.collection,
           'order_number', pv.order_number, 'session_id', pv.session_id,
           'source', pv.source, 'device', pv.device, 'os', pv.os, 'browser', pv.browser
         ) order by pv.created_at), '[]'::jsonb)
    into result
  from (
    select * from public.page_views where visitor_id = p_visitor order by created_at desc limit 300
  ) pv
  left join public.products pr on pr.slug = pv.product_slug;

  return result;
end;
$$;

revoke all on function public.analytics_journey(text) from public;
grant execute on function public.analytics_journey(text) to authenticated;
