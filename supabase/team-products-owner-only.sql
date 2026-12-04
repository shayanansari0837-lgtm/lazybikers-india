-- Staff can no longer add, edit or delete products or product photos (owner only).
-- Run once in Supabase → SQL Editor. (Already included in team.sql for new setups.)

drop policy if exists "Team only: add products" on public.products;
create policy "Team only: add products" on public.products as restrictive for insert to authenticated
  with check ((select public.is_owner()));
drop policy if exists "Team only: edit products" on public.products;
create policy "Team only: edit products" on public.products as restrictive for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "Team only: delete products" on public.products;
create policy "Team only: delete products" on public.products as restrictive for delete to authenticated
  using ((select public.is_owner()));

drop policy if exists "Team only: upload product images" on storage.objects;
create policy "Team only: upload product images" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'product-images' or (select public.is_owner()));
drop policy if exists "Team only: update product images" on storage.objects;
create policy "Team only: update product images" on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'product-images' or (select public.is_owner()));
drop policy if exists "Team only: delete product images" on storage.objects;
create policy "Team only: delete product images" on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'product-images' or (select public.is_owner()));
