-- Lazy Bikers India: saved shopping carts (for the admin "Carts" tab).
-- Run once in Supabase → SQL Editor.

create table if not exists public.carts (
  visitor_id text primary key,
  items jsonb not null default '[]'::jsonb,
  item_count int not null default 0,
  value numeric not null default 0,
  contact jsonb,
  status text not null default 'browsing' check (status in ('browsing', 'checkout')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists carts_updated_at_idx on public.carts (updated_at desc);

alter table public.carts enable row level security;

-- Only the logged-in admin can see or delete carts. Visitors cannot read anyone's cart.
create policy "Admin can view carts" on public.carts for select to authenticated using (true);
create policy "Admin can delete carts" on public.carts for delete to authenticated using (true);

-- The website saves a visitor's cart only through this function.
-- Prices come from the products table. An empty cart (e.g. after ordering) removes the row.
create or replace function public.save_cart(p_visitor text, p_cart jsonb, p_contact jsonb default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  prod record;
  qty int;
  cart_items jsonb := '[]'::jsonb;
  total numeric := 0;
  cnt int := 0;
  cust jsonb := null;
begin
  if p_visitor is null or p_visitor !~ '^[a-z0-9]{16,40}$' then
    raise exception 'Invalid visitor';
  end if;

  -- Housekeeping: forget carts nobody has touched for 30 days.
  delete from carts where updated_at < now() - interval '30 days';

  if p_cart is null or jsonb_typeof(p_cart) <> 'array' or jsonb_array_length(p_cart) = 0 then
    delete from carts where visitor_id = p_visitor;
    return;
  end if;
  if jsonb_array_length(p_cart) > 50 then
    raise exception 'Cart too large';
  end if;

  for line in select * from jsonb_array_elements(p_cart) loop
    qty := least(greatest(coalesce((line->>'qty')::int, 1), 1), 99);
    select id, name, slug, price, images into prod from products where id = (line->>'id')::bigint;
    if found then
      cart_items := cart_items || jsonb_build_object(
        'id', prod.id, 'name', prod.name, 'slug', prod.slug, 'price', prod.price, 'qty', qty,
        'variant', nullif(left(coalesce(line->>'variant', ''), 60), ''),
        'image', to_jsonb(prod.images)->>0
      );
      total := total + prod.price * qty;
      cnt := cnt + qty;
    end if;
  end loop;

  if cnt = 0 then
    delete from carts where visitor_id = p_visitor;
    return;
  end if;

  -- Contact details typed on the checkout page (only kept when the phone number is valid).
  if p_contact is not null and coalesce(p_contact->>'phone', '') ~ '^[6-9][0-9]{9}$' then
    cust := jsonb_build_object(
      'name', left(trim(coalesce(p_contact->>'name', '')), 100),
      'phone', p_contact->>'phone',
      'email', left(trim(coalesce(p_contact->>'email', '')), 150),
      'city', left(trim(coalesce(p_contact->>'city', '')), 100)
    );
  end if;

  insert into carts (visitor_id, items, item_count, value, contact, status, updated_at)
  values (p_visitor, cart_items, cnt, total, cust, case when cust is null then 'browsing' else 'checkout' end, now())
  on conflict (visitor_id) do update set
    items = excluded.items,
    item_count = excluded.item_count,
    value = excluded.value,
    contact = coalesce(excluded.contact, carts.contact),
    status = case when coalesce(excluded.contact, carts.contact) is null then 'browsing' else 'checkout' end,
    updated_at = now();
end;
$$;

revoke all on function public.save_cart(text, jsonb, jsonb) from public;
grant execute on function public.save_cart(text, jsonb, jsonb) to anon, authenticated;
