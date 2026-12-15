-- Lazy Bikers India: analytics part 2 (admin → Analytics: funnel, products, searches, WhatsApp/Call).
-- Run once in Supabase → SQL Editor AFTER supabase/analytics.sql (paste everything, click Run). Safe to run again.
--
-- Adds four kinds of records next to page views, under the same anonymous visitor id:
--   add_to_cart       a product was added to the cart (product, quantity, size/variant)
--   checkout_details  a valid phone number was typed at checkout (only the fact, no details are stored here)
--   search            a shop search (the words typed, long numbers hidden, and how many products matched)
--   contact           the WhatsApp or Call button/link was tapped (and on which page)
-- Like page views, these are deleted after 90 days and only the Owner can read them.

/* ---------- 1. Table: new kinds and columns ---------- */

alter table public.page_views add column if not exists qty int;
alter table public.page_views add column if not exists variant text;
alter table public.page_views add column if not exists search_term text;
alter table public.page_views add column if not exists results int;
alter table public.page_views add column if not exists contact text;

alter table public.page_views drop constraint if exists page_views_kind_check;
alter table public.page_views add constraint page_views_kind_check
  check (kind in ('view', 'order', 'add_to_cart', 'checkout_details', 'search', 'contact'));

create index if not exists page_views_kind_idx on public.page_views (kind, created_at desc);

/* ---------- 2. Website: record one event (replaces the part-1 version) ---------- */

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
  v_slug    text := nullif(left(p->>'product_slug', 120), '');
  v_qty     int;
  v_variant text;
  v_term    text;
  v_results int;
  v_contact text;
begin
  if v_visitor is null or v_visitor !~ '^[a-z0-9]{16,40}$' then return; end if;
  if v_session is null or v_session !~ '^[a-z0-9]{8,40}$' then return; end if;
  if v_kind not in ('view', 'order', 'add_to_cart', 'checkout_details', 'search', 'contact') or left(v_path, 1) <> '/' then return; end if;

  -- Flood guard: at most 120 records per visitor in 10 minutes.
  if (select count(*) from public.page_views
      where visitor_id = v_visitor and created_at > now() - interval '10 minutes') >= 120 then
    return;
  end if;

  if v_kind = 'order' then
    -- Must name a real order placed in the last hour.
    if v_order is null or not exists (
      select 1 from public.orders o where o.order_number = v_order and o.created_at > now() - interval '1 hour'
    ) then
      return;
    end if;
  else
    v_order := null;
  end if;

  if v_kind = 'add_to_cart' then
    -- Must name a real product.
    if v_slug is null or not exists (select 1 from public.products pr where pr.slug = v_slug) then return; end if;
    v_qty := case when coalesce(p->>'qty', '') ~ '^[0-9]{1,3}$' then least(greatest((p->>'qty')::int, 1), 99) else 1 end;
    v_variant := nullif(left(regexp_replace(coalesce(p->>'variant', ''), '[[:cntrl:]<>]', '', 'g'), 60), '');
  end if;

  if v_kind = 'search' then
    -- Lower case, no control characters, runs of 4+ digits hidden (in case a phone number was typed).
    v_term := lower(btrim(regexp_replace(regexp_replace(coalesce(p->>'search_term', ''), '[[:cntrl:]<>]', ' ', 'g'), '\s+', ' ', 'g')));
    v_term := left(regexp_replace(v_term, '[0-9]{4,}', '#', 'g'), 60);
    if length(v_term) < 2 then return; end if;
    v_results := case when coalesce(p->>'results', '') ~ '^[0-9]{1,5}$' then (p->>'results')::int else null end;
  end if;

  if v_kind = 'contact' then
    v_contact := p->>'contact';
    if v_contact is null or v_contact not in ('whatsapp', 'call') then return; end if;
  end if;

  insert into public.page_views
    (kind, visitor_id, session_id, path, page_type, product_slug, collection, source, device, os, browser, order_number,
     qty, variant, search_term, results, contact)
  values (
    v_kind, v_visitor, v_session, v_path,
    case when p->>'page_type' in ('home', 'product', 'collection', 'shop', 'checkout', 'track', 'about', 'contact', 'policy', 'other')
         then p->>'page_type' else 'other' end,
    v_slug,
    nullif(left(p->>'collection', 60), ''),
    coalesce(nullif(left(lower(regexp_replace(coalesce(p->>'source', ''), '[^a-zA-Z0-9._-]', '', 'g')), 40), ''), 'direct'),
    case when p->>'device' in ('mobile', 'tablet', 'desktop') then p->>'device' else 'desktop' end,
    case when p->>'os' in ('android', 'ios', 'windows', 'mac', 'linux', 'chromeos') then p->>'os' else 'other' end,
    case when p->>'browser' in ('chrome', 'safari', 'firefox', 'edge', 'samsung', 'opera') then p->>'browser' else 'other' end,
    v_order, v_qty, v_variant, v_term, v_results, v_contact
  );

  -- Housekeeping: now and then, forget records older than 90 days.
  if random() < 0.005 then
    delete from public.page_views where created_at < now() - interval '90 days';
  end if;
end;
$$;

revoke all on function public.log_visit(jsonb) from public;
grant execute on function public.log_visit(jsonb) to anon, authenticated;

/* ---------- 3. Admin: funnel, products, searches, WhatsApp/Call for a date range ---------- */

create or replace function public.analytics_insights(p_from timestamptz, p_to timestamptz)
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
  prod as (
    select slug, name, position('brand-new' in coalesce(tags::text, '')) > 0 as brand_new from public.products
  ),
  -- Units sold per product: every order in the range (not only tracked visitors), cancelled orders left out.
  sold as (
    select it->>'slug' as slug, sum(coalesce((it->>'qty')::int, 1)) as units, count(distinct o.order_number) as orders
    from public.orders o, jsonb_array_elements(o.items) it
    where o.created_at >= p_from and o.created_at < p_to and o.status <> 'cancelled' and it->>'slug' is not null
    group by 1
  ),
  pv as (
    select product_slug as slug,
           count(*) filter (where kind = 'view') as views,
           count(distinct visitor_id) filter (where kind = 'view') as viewers,
           count(distinct visitor_id) filter (where kind = 'add_to_cart') as carted
    from v where product_slug is not null group by 1
  ),
  prows as (
    select coalesce(pv.slug, sold.slug) as slug,
           coalesce(pr.name, pv.slug, sold.slug) as name,
           coalesce(pr.brand_new, false) as brand_new,
           coalesce(pv.views, 0) as views, coalesce(pv.viewers, 0) as viewers, coalesce(pv.carted, 0) as carted,
           coalesce(sold.units, 0) as sold, coalesce(sold.orders, 0) as sold_orders
    from pv full join sold on sold.slug = pv.slug
    left join prod pr on pr.slug = coalesce(pv.slug, sold.slug)
  )
  select jsonb_build_object(
    -- When part 2 started recording (all time), so the page can say "since …".
    'since', (select min(created_at) from public.page_views where kind in ('add_to_cart', 'checkout_details', 'search', 'contact')),

    -- Each step counts visitors (people), not clicks.
    'funnel', jsonb_build_object(
      'visitors',        (select count(distinct visitor_id) from v where kind = 'view'),
      'viewed_product',  (select count(distinct visitor_id) from v where kind = 'view' and page_type = 'product'),
      'added_to_cart',   (select count(distinct visitor_id) from v where kind = 'add_to_cart'),
      'opened_checkout', (select count(distinct visitor_id) from v where kind = 'view' and page_type = 'checkout'),
      'filled_details',  (select count(distinct visitor_id) from v where kind = 'checkout_details'),
      'ordered',         (select count(distinct visitor_id) from v where kind = 'order')
    ),

    'products', coalesce((
      select jsonb_agg(t order by t.views desc, t.sold desc, t.name) from (
        select * from prows order by views desc, sold desc, name limit 25
      ) t
    ), '[]'::jsonb),

    'searches', coalesce((
      select jsonb_agg(t order by t.searches desc, t.term) from (
        select search_term as term, count(*) as searches, count(distinct visitor_id) as visitors,
               (array_agg(results order by created_at desc))[1] as results
        from v where kind = 'search' group by search_term
        order by count(*) desc, search_term limit 15
      ) t
    ), '[]'::jsonb),

    'no_results', coalesce((
      select jsonb_agg(t order by t.searches desc, t.term) from (
        select search_term as term, count(*) as searches, count(distinct visitor_id) as visitors
        from v where kind = 'search' and results = 0 group by search_term
        order by count(*) desc, search_term limit 15
      ) t
    ), '[]'::jsonb),

    'contact', jsonb_build_object(
      'whatsapp', (select count(*) from v where kind = 'contact' and contact = 'whatsapp'),
      'call',     (select count(*) from v where kind = 'contact' and contact = 'call'),
      'people',   (select count(distinct visitor_id) from v where kind = 'contact'),
      'pages', coalesce((
        select jsonb_agg(t order by t.taps desc, t.path) from (
          select w.path, w.page_type, coalesce(pr.name, w.product_slug) as product,
                 count(*) as taps,
                 count(*) filter (where w.contact = 'whatsapp') as whatsapp,
                 count(*) filter (where w.contact = 'call') as call
          from v w left join prod pr on pr.slug = w.product_slug
          where w.kind = 'contact'
          group by w.path, w.page_type, pr.name, w.product_slug
          order by count(*) desc, w.path limit 10
        ) t
      ), '[]'::jsonb)
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.analytics_insights(timestamptz, timestamptz) from public;
grant execute on function public.analytics_insights(timestamptz, timestamptz) to authenticated;

/* ---------- 4. Admin: one visitor's journey, now with the new kinds ---------- */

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
           'source', pv.source, 'device', pv.device, 'os', pv.os, 'browser', pv.browser,
           'qty', pv.qty, 'variant', pv.variant, 'search_term', pv.search_term, 'results', pv.results, 'contact', pv.contact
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
