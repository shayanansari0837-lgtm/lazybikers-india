-- UNDO for supabase/team.sql: removes Owner/Staff, the Team list and the device controls.
-- Products, orders and carts are NOT touched.
-- IMPORTANT: first delete staff login accounts in Supabase → Authentication → Users,
-- because after this every account that can log in gets full admin access again.

drop policy if exists "Team only: orders" on public.orders;
drop policy if exists "Team only: carts" on public.carts;
drop policy if exists "Team only: add products" on public.products;
drop policy if exists "Team only: edit products" on public.products;
drop policy if exists "Team only: delete products" on public.products;
drop policy if exists "Team only: upload product images" on storage.objects;
drop policy if exists "Team only: update product images" on storage.objects;
drop policy if exists "Team only: delete product images" on storage.objects;

drop function if exists public.admin_me();
drop function if exists public.admin_sessions();
drop function if exists public.admin_logout(uuid[]);
drop function if exists public.admin_add_staff(text, text);
drop function if exists public.admin_update_staff(uuid, text, boolean);
drop function if exists public.admin_remove_staff(uuid);
drop function if exists public.admin_transfer_owner(uuid, text);

drop table if exists public.admin_users;   -- also removes its own rules

drop function if exists public.is_owner();
drop function if exists public.is_admin();
drop function if exists public.current_session_ok();
