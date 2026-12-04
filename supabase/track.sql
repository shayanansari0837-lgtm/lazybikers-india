-- Lazy Bikers India: Track Order.
-- Adds courier details + status dates to orders, and a safe "track my order" function for customers.
-- Run once in Supabase → SQL Editor.

/* ---------- 1. New columns on orders ---------- */
alter table public.orders
  add column if not exists courier text,
  add column if not exists tracking_number text,
  add column if not exists tracking_url text,
  add column if not exists status_at jsonb not null default '{}'::jsonb; -- {"confirmed": "...", "shipped": "..."}

/* ---------- 2. Remember when each status was reached ---------- */
create or replace function public.orders_status_time()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.status_at := coalesce(new.status_at, '{}'::jsonb) || jsonb_build_object(new.status, now());
  end if;
  return new;
end $$;

drop trigger if exists orders_status_time on public.orders;
create trigger orders_status_time before update on public.orders
  for each row execute function public.orders_status_time();

/* ---------- 3. Customer: track an order with order number + phone ---------- */
-- Both must match. Returns only what the customer needs: no full address, email, GST or private notes.
create or replace function public.track_order(p_number text, p_phone text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  v_phone text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
begin
  select * into o from public.orders
  where upper(order_number) = upper(trim(coalesce(p_number, '')))
    and customer->>'phone' = v_phone
    and length(v_phone) = 10;

  if not found then
    perform pg_sleep(0.4); -- slows down anyone guessing numbers
    return null;
  end if;

  return jsonb_build_object(
    'order_number', o.order_number,
    'created_at', o.created_at,
    'status', o.status,
    'status_at', o.status_at,
    'payment_status', o.payment_status,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                'name', i->>'name', 'slug', i->>'slug', 'image', i->'image', 'variant', i->'variant',
                'qty', (i->>'qty')::int, 'price', (i->>'price')::numeric)), '[]'::jsonb)
              from jsonb_array_elements(o.items) i),
    'subtotal', o.subtotal,
    'shipping', o.shipping,
    'total', o.total,
    'name', split_part(o.customer->>'name', ' ', 1),
    'city', o.customer->>'city',
    'state', o.customer->>'state',
    'courier', o.courier,
    'tracking_number', o.tracking_number,
    'tracking_url', o.tracking_url
  );
end $$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
