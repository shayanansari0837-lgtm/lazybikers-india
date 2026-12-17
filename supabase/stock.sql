-- Lazy Bikers India: stock is checked and reduced when an order is placed.
-- Run once in Supabase → SQL Editor AFTER free-delivery.sql (paste everything, click Run). Safe to run again.
--
-- • Products with a stock number: an order can't take more than is left; the stock goes down when the
--   order is placed. A pre-owned bike has stock 1, so after one order it shows "Sold out".
--   Two people ordering the same bike at the same moment: only the first order goes through.
-- • Products with an empty stock are not counted and can always be ordered (as before).
-- • Cancelling an order (or deleting one that wasn't cancelled) puts its items back in stock;
--   un-cancelling takes them out again.

/* ---------- 1. Place an order (replaces the free-delivery.sql version; delivery stays free) ---------- */

create or replace function public.place_order(p_customer jsonb, p_cart jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  prod record;
  want record;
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
  end loop;

  -- Stock check. Rows are locked (in id order, so two orders can't block each other) until this
  -- order is saved: a second order for the same bike waits here and then sees stock 0.
  for want in
    select (e->>'id')::bigint as id, sum((e->>'qty')::int) as qty
    from jsonb_array_elements(p_cart) e group by 1 order by 1
  loop
    select id, name, stock into prod from products where id = want.id for update;
    if not found then
      raise exception 'A product in your cart is no longer available. Please remove it and try again.';
    end if;
    if prod.stock is not null and prod.stock < want.qty then
      if prod.stock <= 0 then
        raise exception 'Sorry, "%" has just been sold. Please remove it from your cart.', prod.name;
      end if;
      raise exception 'Only % of "%" left. Please lower the quantity in your cart.', prod.stock, prod.name;
    end if;
  end loop;

  for line in select * from jsonb_array_elements(p_cart) loop
    qty := (line->>'qty')::int;
    select id, name, slug, price, images into prod from products where id = (line->>'id')::bigint;
    order_items := order_items || jsonb_build_object(
      'id', prod.id, 'name', prod.name, 'slug', prod.slug, 'price', prod.price, 'qty', qty,
      'variant', nullif(left(coalesce(line->>'variant', ''), 60), ''),
      'image', to_jsonb(prod.images)->>0
    );
    sub := sub + prod.price * qty;
  end loop;

  -- Take the items out of stock (only products that keep a stock number).
  update products p set stock = greatest(p.stock - w.qty, 0)
  from (select (e->>'id')::bigint as id, sum((e->>'qty')::int) as qty from jsonb_array_elements(p_cart) e group by 1) w
  where p.id = w.id and p.stock is not null;

  ship := 0; -- free delivery in Mumbai; outside Mumbai, transport is confirmed on the call
  num := 'LB-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 5));

  insert into orders (order_number, customer, items, subtotal, shipping, total)
  values (num, cust, order_items, sub, ship, sub + ship);

  return jsonb_build_object('order_number', num, 'total', sub + ship);
end;
$$;

revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

/* ---------- 2. Cancelling / deleting an order puts its items back in stock ---------- */

create or replace function public.orders_restock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sign int := 0;  -- +1 = put back in stock, -1 = take out again
  v_items jsonb;
begin
  if tg_op = 'DELETE' then
    if old.status <> 'cancelled' then v_sign := 1; end if;
    v_items := old.items;
  elsif new.status is distinct from old.status then
    if new.status = 'cancelled' then v_sign := 1;
    elsif old.status = 'cancelled' then v_sign := -1;
    end if;
    v_items := new.items;
  end if;

  if v_sign <> 0 then
    update public.products p set stock = greatest(p.stock + v_sign * w.qty, 0)
    from (
      select (i->>'id')::bigint as id, sum(coalesce((i->>'qty')::int, 1)) as qty
      from jsonb_array_elements(v_items) i where i->>'id' is not null group by 1
    ) w
    where p.id = w.id and p.stock is not null;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists orders_restock on public.orders;
create trigger orders_restock after update of status or delete on public.orders
  for each row execute function public.orders_restock();

/* ---------- 3. One time: pre-owned bicycles without a stock number get one ---------- */
-- 1 if it is still for sale, 0 if an order (not cancelled) already has it.
-- Only touches pre-owned products in the Bicycles category whose stock is empty.
update public.products p
set stock = case when exists (
    select 1 from public.orders o, jsonb_array_elements(o.items) i
    where o.status <> 'cancelled' and (i->>'id')::bigint = p.id
  ) then 0 else 1 end
where p.stock is null
  and p.category = 'bicycles'
  and position('brand-new' in coalesce(p.tags::text, '')) = 0;
