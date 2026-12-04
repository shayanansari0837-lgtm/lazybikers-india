-- Lazy Bikers admin team: Owner + Staff accounts, logged-in devices, instant logout.
-- Run once in Supabase → SQL Editor (paste everything, click Run).
-- To remove it again, run supabase/team-undo.sql.

/* ---------- 1. Team list ---------- */

create table if not exists public.admin_team (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  name       text not null default '',
  role       text not null default 'staff' check (role in ('owner', 'staff')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
-- Only one owner at a time.
create unique index if not exists admin_team_one_owner on public.admin_team (role) where role = 'owner';
alter table public.admin_team enable row level security;

-- The existing admin account (the first account ever created) becomes the Owner.
insert into public.admin_team (user_id, email, name, role)
select id, email, 'Owner', 'owner'
from auth.users
where not exists (select 1 from public.admin_team where role = 'owner')
order by created_at
limit 1
on conflict (user_id) do nothing;

/* ---------- 2. Checks used by the security rules ---------- */

-- Is this login (device) still active? False right after the owner logs it out.
create or replace function public.current_session_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and s.user_id = auth.uid()
  )
$$;

-- Active team member with a live login.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_team a where a.user_id = auth.uid() and a.active)
     and public.current_session_ok()
$$;

-- The owner, with a live login.
create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_team a where a.user_id = auth.uid() and a.active and a.role = 'owner')
     and public.current_session_ok()
$$;

/* ---------- 3. Security rules ---------- */

drop policy if exists "Team: view" on public.admin_team;
create policy "Team: view" on public.admin_team for select to authenticated
  using (user_id = auth.uid() or (select public.is_owner()));

-- "Restrictive" rules are added on top of the existing ones: a logged-in account can only
-- see or change orders and carts if it is an active team member with a live login.
-- Products and product photos: only the owner can add, edit or delete them.
drop policy if exists "Team only: orders" on public.orders;
create policy "Team only: orders" on public.orders as restrictive for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Team only: carts" on public.carts;
create policy "Team only: carts" on public.carts as restrictive for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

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

/* ---------- 4. Actions used by the admin page ---------- */

-- Who am I? status: ok | not_member | session_ended
create or replace function public.admin_me()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when not public.current_session_ok() then jsonb_build_object('status', 'session_ended')
    else coalesce(
      (select jsonb_build_object('status', 'ok', 'name', a.name, 'email', a.email, 'role', a.role)
         from public.admin_team a where a.user_id = auth.uid() and a.active),
      jsonb_build_object('status', 'not_member'))
  end
$$;

-- Owner: every logged-in device.
create or replace function public.admin_sessions()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can see logged-in devices.'; end if;
  return coalesce((
    select jsonb_agg(x order by x->>'last_active' desc)
    from (
      select jsonb_build_object(
        'id', s.id,
        'user_id', s.user_id,
        'email', u.email,
        'name', a.name,
        'role', a.role,
        'active', a.active,
        'created_at', s.created_at,
        'last_active', greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'UTC'),
        'user_agent', s.user_agent,
        'ip', host(s.ip),
        'current', s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      ) as x
      from auth.sessions s
      join auth.users u on u.id = s.user_id
      left join public.admin_team a on a.user_id = s.user_id
      where s.not_after is null or s.not_after > now()
    ) t
  ), '[]'::jsonb);
end $$;

-- Owner: log out the given devices (never the one making the request).
create or replace function public.admin_logout(p_sessions uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_owner() then raise exception 'Only the owner can log out devices.'; end if;
  delete from auth.sessions
  where id = any(p_sessions)
    and id <> nullif(auth.jwt() ->> 'session_id', '')::uuid;
  get diagnostics n = row_count;
  return n;
end $$;

-- Owner: add a staff member (their login account must already exist in Supabase → Authentication).
create or replace function public.admin_add_staff(p_email text, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid; v_email text;
begin
  if not public.is_owner() then raise exception 'Only the owner can add staff.'; end if;
  select id, email into v_user, v_email from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'No login account with this email yet. First create it in Supabase → Authentication → Users → Add user.';
  end if;
  if exists (select 1 from public.admin_team where user_id = v_user and role = 'owner') then
    raise exception 'This is the owner account.';
  end if;
  insert into public.admin_team (user_id, email, name, role, active)
  values (v_user, v_email, coalesce(nullif(trim(p_name), ''), split_part(v_email, '@', 1)), 'staff', true)
  on conflict (user_id) do update set name = excluded.name, email = excluded.email, active = true;
end $$;

-- Owner: rename, turn off (logs out everywhere) or turn on a staff member.
create or replace function public.admin_update_staff(p_user uuid, p_name text default null, p_active boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can change staff.'; end if;
  if exists (select 1 from public.admin_team where user_id = p_user and role = 'owner') and p_active is false then
    raise exception 'The owner account cannot be turned off.';
  end if;
  update public.admin_team
  set name = coalesce(nullif(trim(p_name), ''), name),
      active = coalesce(p_active, active)
  where user_id = p_user;
  if p_active is false then delete from auth.sessions where user_id = p_user; end if;
end $$;

-- Owner: remove a staff member from the team (logs them out everywhere).
create or replace function public.admin_remove_staff(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can remove staff.'; end if;
  if exists (select 1 from public.admin_team where user_id = p_user and role = 'owner') then
    raise exception 'The owner account cannot be removed.';
  end if;
  delete from public.admin_team where user_id = p_user;
  delete from auth.sessions where user_id = p_user;
end $$;

-- Owner: hand ownership to an active staff member. Needs the owner's password.
create or replace function public.admin_transfer_owner(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_ok boolean;
begin
  if not public.is_owner() then raise exception 'Only the owner can change the owner.'; end if;
  select u.encrypted_password = extensions.crypt(p_password, u.encrypted_password) into v_ok
  from auth.users u where u.id = auth.uid();
  if not coalesce(v_ok, false) then raise exception 'Wrong password.'; end if;
  if not exists (select 1 from public.admin_team where user_id = p_user and role = 'staff' and active) then
    raise exception 'Choose an active staff member.';
  end if;
  update public.admin_team set role = 'staff' where user_id = auth.uid();
  update public.admin_team set role = 'owner' where user_id = p_user;
end $$;

/* ---------- 5. Who may call what ---------- */

revoke all on function public.current_session_ok(), public.is_admin(), public.is_owner(), public.admin_me(),
  public.admin_sessions(), public.admin_logout(uuid[]), public.admin_add_staff(text, text),
  public.admin_update_staff(uuid, text, boolean), public.admin_remove_staff(uuid),
  public.admin_transfer_owner(uuid, text)
  from public, anon;
grant execute on function public.current_session_ok(), public.is_admin(), public.is_owner(), public.admin_me(),
  public.admin_sessions(), public.admin_logout(uuid[]), public.admin_add_staff(text, text),
  public.admin_update_staff(uuid, text, boolean), public.admin_remove_staff(uuid),
  public.admin_transfer_owner(uuid, text)
  to authenticated;

/* ---------- 6. Check: this should show your email as the owner ---------- */
select email, name, role, active from public.admin_team;

/* ---------- EMERGENCY: make another account the owner ----------
   Use only if the owner cannot log in. Replace the email, then run just these 4 lines:

update public.admin_team set role = 'staff' where role = 'owner';
insert into public.admin_team (user_id, email, name, role)
select id, email, 'Owner', 'owner' from auth.users where lower(email) = lower('new-owner@example.com')
on conflict (user_id) do update set role = 'owner', active = true;
*/
