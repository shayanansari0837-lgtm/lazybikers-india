-- Lazy Bikers India: more delivery steps for orders + a short note per step for the customer.
-- Run once in Supabase → SQL Editor AFTER supabase/track.sql (paste everything, click Run). Safe to run again.
--
-- Steps: new (Order placed) → confirmed → packed → shipped (shown as "Dispatched") → in_transit (On the way)
--        → out_for_delivery → delivered, or cancelled.
-- Existing orders keep their status; nothing is deleted.

/* ---------- 1. Allowed statuses ---------- */

-- Remove the old rule (whatever its name), then add the new one.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.orders'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%''confirmed''%'
  loop
    execute format('alter table public.orders drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.orders add constraint orders_status_check
  check (status in ('new', 'confirmed', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'));

/* ---------- 2. A short note per step, shown to the customer ---------- */
-- e.g. {"in_transit": "Reached the Pune hub", "out_for_delivery": "Delivery between 4 and 7 pm"}
alter table public.orders add column if not exists status_notes jsonb not null default '{}'::jsonb;

/* ---------- 3. Customer: track an order (same as track.sql, now with the notes) ---------- */
-- Order number and phone must both match. Returns only what the customer needs:
-- no full address, email, GST or private notes.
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
    'status_notes', o.status_notes,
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
