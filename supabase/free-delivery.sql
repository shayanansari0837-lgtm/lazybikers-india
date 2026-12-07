-- Lazy Bikers India: no delivery charge on website orders.
-- Delivery is free in Mumbai; outside Mumbai, transport is charged at actual cost and confirmed on the call.
-- Run once in Supabase → SQL Editor. (Replaces the place_order function; nothing else changes.)

create or replace function public.place_order(p_customer jsonb, p_cart jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  prod record;
  qty int;
  order_items jsonb := '[]'::jsonb;
  sub numeric := 0;
  ship numeric;
  num text;
  cust jsonb;
begin
  if p_cart is null or jsonb_typeof(p_cart) <> 'array' or jsonb_array_length(p_cart) = 0 or jsonb_array_length(p_cart) > 50 then
    raise exception 'Your cart is empty';
  end if;

  cust := jsonb_build_object(
    'name', left(trim(p_customer->>'name'), 100),
    'phone', p_customer->>'phone',
    'email', left(trim(coalesce(p_customer->>'email', '')), 150),
    'pincode', p_customer->>'pincode',
    'city', left(trim(p_customer->>'city'), 100),
    'state', left(trim(p_customer->>'state'), 100),
    'address1', left(trim(p_customer->>'address1'), 200),
    'address2', left(trim(p_customer->>'address2'), 200),
    'landmark', left(trim(coalesce(p_customer->>'landmark', '')), 150),
    'gstin', left(upper(trim(coalesce(p_customer->>'gstin', ''))), 15),
    'business', left(trim(coalesce(p_customer->>'business', '')), 150),
    'note', left(trim(coalesce(p_customer->>'note', '')), 500)
  );

  if coalesce(length(cust->>'name'), 0) < 2
     or coalesce(cust->>'phone', '') !~ '^[6-9][0-9]{9}$'
     or coalesce(cust->>'pincode', '') !~ '^[1-9][0-9]{5}$'
     or coalesce(length(cust->>'address1'), 0) < 3
     or coalesce(length(cust->>'city'), 0) < 2 then
    raise exception 'Please check your contact and address details';
  end if;

  for line in select * from jsonb_array_elements(p_cart) loop
    qty := (line->>'qty')::int;
    if qty is null or qty < 1 or qty > 20 then
      raise exception 'Invalid quantity in cart';
    end if;
    select id, name, slug, price, images into prod from products where id = (line->>'id')::bigint;
    if not found then
      raise exception 'A product in your cart is no longer available. Please remove it and try again.';
    end if;
    order_items := order_items || jsonb_build_object(
      'id', prod.id, 'name', prod.name, 'slug', prod.slug, 'price', prod.price, 'qty', qty,
      'variant', nullif(left(coalesce(line->>'variant', ''), 60), ''),
      'image', to_jsonb(prod.images)->>0
    );
    sub := sub + prod.price * qty;
  end loop;

  ship := 0; -- free delivery in Mumbai; outside Mumbai, transport is confirmed on the call
  num := 'LB-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 5));

  insert into orders (order_number, customer, items, subtotal, shipping, total)
  values (num, cust, order_items, sub, ship, sub + ship);

  return jsonb_build_object('order_number', num, 'total', sub + ship);
end;
$$;

revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;
