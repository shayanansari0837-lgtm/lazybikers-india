-- Lazy Bikers India: GST page (Admin → GST). Owner only.
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- 1. gst_settings  – one row: GSTIN, scheme, margin scheme on/off, HSN + rate per category.
-- 2. product_costs – per product: purchase price (for the margin scheme on pre-owned
--                    pieces) and optional HSN / rate that override the category.
-- Customers can never read either table (purchase prices stay private).

/* ---------- 1. Settings ---------- */
create table if not exists public.gst_settings (
  id int primary key default 1 check (id = 1),
  gstin text,
  scheme text not null default 'regular' check (scheme in ('regular', 'composition', 'none')),
  composition_rate numeric not null default 1 check (composition_rate >= 0 and composition_rate <= 10),
  margin_scheme boolean not null default true,
  -- { "bicycles": { "hsn": "8712", "rate": 5 }, ... }  rate in %
  categories jsonb not null default '{}'::jsonb,
  confirmed boolean not null default false, -- ticked once the CA has checked the rates
  updated_at timestamptz not null default now()
);

-- Suggested starting values. They are only a starting point: confirm them with your CA
-- and change them on the GST page.
insert into public.gst_settings (id, categories) values (1, '{
  "bicycles":    { "hsn": "8712", "rate": 5 },
  "cycle-parts": { "hsn": "8714", "rate": 5 },
  "accessories": { "hsn": "",     "rate": 18 },
  "apparel":     { "hsn": "",     "rate": 5 }
}'::jsonb)
on conflict (id) do nothing;

alter table public.gst_settings enable row level security;
drop policy if exists "Owner: GST settings" on public.gst_settings;
create policy "Owner: GST settings" on public.gst_settings for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

/* ---------- 2. Purchase prices + per-product HSN / rate ---------- */
create table if not exists public.product_costs (
  product_id bigint primary key references public.products (id) on delete cascade,
  purchase_price numeric check (purchase_price >= 0), -- what you paid for one piece
  hsn text,                                            -- empty = use the category's
  gst_rate numeric check (gst_rate >= 0 and gst_rate <= 40), -- empty = use the category's
  updated_at timestamptz not null default now()
);

alter table public.product_costs enable row level security;
drop policy if exists "Owner: product costs" on public.product_costs;
create policy "Owner: product costs" on public.product_costs for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

revoke all on public.gst_settings, public.product_costs from anon;
grant select, insert, update, delete on public.gst_settings, public.product_costs to authenticated;
